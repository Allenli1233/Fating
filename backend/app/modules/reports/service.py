from collections.abc import Callable
import hashlib
import json
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.llm import generate_json
from app.models.entities import Consent, DemoPayment, GeneratedReport, Match, User, utc_now
from app.modules.reports.schemas import ReportPayload
from app.modules.reports.templates import template_for


class ConsentRequired(Exception):
    pass


class LockedReport(Exception):
    pass


PROMPT_VERSION = "hackathon-v1"
LOCKED_TASKS = {"career_report", "wealth_report", "marriage_report"}
BANNED_PHRASES = {"命中注定", "一定离婚", "克夫", "克妻", "保证收益", "必然失败"}
LLMCallable = Callable[[str, dict[str, object]], dict[str, Any]]


def _canonical_hash(task_type: str, facts: dict[str, object]) -> str:
    payload = json.dumps(
        {"task_type": task_type, "facts": facts, "prompt_version": PROMPT_VERSION},
        ensure_ascii=False,
        sort_keys=True,
        separators=(",", ":"),
    )
    return hashlib.sha256(payload.encode()).hexdigest()


def _is_safe(content: dict[str, Any]) -> bool:
    rendered = json.dumps(content, ensure_ascii=False)
    return not any(phrase in rendered for phrase in BANNED_PHRASES)


def _payment_exists(session: Session, user_id: str, task_type: str) -> bool:
    return session.scalar(
        select(DemoPayment.id).where(
            DemoPayment.user_id == user_id,
            DemoPayment.report_type == task_type,
            DemoPayment.status == "success",
            DemoPayment.is_demo.is_(True),
        )
    ) is not None


def generate_report(
    task_type: str,
    facts: dict[str, object],
    *,
    session: Session | None = None,
    llm_generate: LLMCallable | None = None,
) -> ReportPayload:
    if task_type in LOCKED_TASKS:
        user_id = str(facts.get("user_id", ""))
        if session is None or not _payment_exists(session, user_id, task_type):
            raise LockedReport("demo payment is required")

    input_hash = _canonical_hash(task_type, facts)
    if session is not None:
        cached = session.scalar(
            select(GeneratedReport).where(
                GeneratedReport.input_hash == input_hash,
                GeneratedReport.task_type == task_type,
                GeneratedReport.prompt_version == PROMPT_VERSION,
            )
        )
        if cached:
            return ReportPayload(
                report_id=cached.id,
                task_type=task_type,
                source=cached.source,
                content=cached.content,
            )

    # 默认走真实 LLM（generate_json）：无 key/网络错误/超时/JSON 解析失败/命中违禁词
    # 时一律回退模板。无 key 时 generate_json 会立即 raise RuntimeError("llm disabled")，
    # 不会发起任何网络请求，因此测试环境（无 key）天然走模板。
    if llm_generate is None:
        llm_generate = generate_json

    source = "template"
    content: dict[str, Any]
    try:
        candidate = llm_generate(task_type, facts)
        if not isinstance(candidate, dict) or not _is_safe(candidate):
            raise ValueError("unsafe or malformed model output")
        content = candidate
        source = "llm"
    except Exception:
        # 任何模型侧失败（含 RuntimeError("llm disabled")、网络/超时/解析、违禁词）
        # 都回退模板。注意：template_for 对未知 task_type 会抛 ValueError；该异常在
        # 本 except 内触发、不被再次捕获，会正常向上传播，交由路由映射为 404。
        content = template_for(task_type, facts)

    for fact_key in ("personality_name", "relationship_type", "keywords"):
        if fact_key in facts:
            content[fact_key] = facts[fact_key]
    if session is None:
        return ReportPayload(
            report_id=input_hash[:36], task_type=task_type, source=source, content=content
        )
    stored = GeneratedReport(
        input_hash=input_hash,
        task_type=task_type,
        prompt_version=PROMPT_VERSION,
        source=source,
        moderation_status="approved",
        content=content,
    )
    session.add(stored)
    session.commit()
    session.refresh(stored)
    return ReportPayload(
        report_id=stored.id,
        task_type=task_type,
        source=stored.source,
        content=stored.content,
    )


def personal_free_report(session: Session, user: User) -> ReportPayload:
    # 免费个人性格报告（#17）：取当前用户的命盘，组装 facts 后走 personality_report。
    # facts 纳入 chart_version=calculation_version（#43），命盘重算后 chart_version 变化，
    # 缓存 input_hash 随之改变，旧缓存自然失效、生成新报告。
    profile = user.bazi_profile
    if profile is None:
        raise ValueError("bazi profile not found")
    facts = {
        "day_master": profile.day_master,
        "day_element": profile.day_element,
        "strength_type": profile.strength_type,
        "chart_version": profile.calculation_version,
    }
    return generate_report("personality_report", facts, session=session)


def request_synastry(session: Session, match_id: str, requester_id: str) -> str:
    match = session.get(Match, match_id)
    if match is None or requester_id not in {match.user_a_id, match.user_b_id}:
        raise ValueError("invalid match or requester")
    for user_id in (match.user_a_id, match.user_b_id):
        consent = session.scalar(
            select(Consent).where(Consent.match_id == match_id, Consent.user_id == user_id)
        )
        if consent is None:
            consent = Consent(match_id=match_id, user_id=user_id)
            session.add(consent)
        if user_id == requester_id:
            consent.decision = "accepted"
            consent.decided_at = utc_now()
    session.commit()
    return match_id


def accept_synastry(session: Session, match_id: str, accepter_id: str) -> None:
    # 真实双向同意：认证用户必须是该 match 成员，只把「自己」这一方的 consent 置 accepted。
    # 与 demo_accept_synastry 的区别：后者替 demo 对方接受，本函数只替调用方本人接受。
    match = session.get(Match, match_id)
    if match is None:
        raise ValueError("match not found")
    if accepter_id not in {match.user_a_id, match.user_b_id}:
        # 非该 match 成员 → 越权，交由路由映射为 403。
        raise PermissionError("caller is not a member of this match")
    consent = session.scalar(
        select(Consent).where(
            Consent.match_id == match_id, Consent.user_id == accepter_id
        )
    )
    if consent is None:
        consent = Consent(match_id=match_id, user_id=accepter_id)
        session.add(consent)
    consent.decision = "accepted"
    consent.decided_at = utc_now()
    session.commit()


def demo_accept_synastry(session: Session, match_id: str, caller_id: str) -> None:
    # 新语义：认证调用方必须是该 match 成员，然后自动替「对方（demo 用户）」接受合盘。
    # 修复越权：此前直接用客户端自报的 user_id 去接受任意人的 consent。
    match = session.get(Match, match_id)
    if match is None:
        raise ValueError("match not found")
    if caller_id not in {match.user_a_id, match.user_b_id}:
        # 非该 match 成员 → 越权，交由路由映射为 403。
        raise PermissionError("caller is not a member of this match")
    # 取另一方（相对于调用方）作为被自动接受的对象。
    other_id = match.user_b_id if caller_id == match.user_a_id else match.user_a_id
    other = session.get(User, other_id)
    if other is None or not other.is_demo:
        # 只能替 demo 对方自动接受，不能替真实用户代为决定。
        raise ValueError("automatic consent is limited to demo users")
    consent = session.scalar(
        select(Consent).where(
            Consent.match_id == match_id, Consent.user_id == other_id
        )
    )
    if consent is None:
        consent = Consent(match_id=match_id, user_id=other_id)
        session.add(consent)
    consent.decision = "accepted"
    consent.decided_at = utc_now()
    session.commit()


def relationship_report(
    session: Session, match_id: str, viewer_id: str
) -> ReportPayload:
    match = session.get(Match, match_id)
    if match is None or viewer_id not in {match.user_a_id, match.user_b_id}:
        raise ValueError("match not found")
    accepted = set(
        session.scalars(
            select(Consent.user_id).where(
                Consent.match_id == match_id, Consent.decision == "accepted"
            )
        )
    )
    if accepted != {match.user_a_id, match.user_b_id}:
        raise ConsentRequired("both users must accept")
    facts = {
        "match_id": match.id,
        "relationship_type": match.relationship_type,
        "keywords": match.recommendation_facts.get("keywords", []),
    }
    return generate_report("relationship_report", facts, session=session)


def create_demo_payment(
    session: Session, user_id: str, report_type: str, display_price_cents: int
) -> DemoPayment:
    if report_type not in LOCKED_TASKS:
        raise ValueError("unsupported paid report")
    payment = DemoPayment(
        user_id=user_id,
        report_type=report_type,
        display_price_cents=display_price_cents,
        status="success",
        is_demo=True,
    )
    session.add(payment)
    session.commit()
    session.refresh(payment)
    return payment

