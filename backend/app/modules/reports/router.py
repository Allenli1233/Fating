from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_session
from app.core.security import get_current_user
from app.models.entities import User
from app.modules.reports.schemas import (
    DemoPaymentRead,
    DemoPaymentRequest,
    ReportPayload,
)
from app.modules.reports.service import (
    ConsentRequired,
    LockedReport,
    accept_synastry,
    create_demo_payment,
    demo_accept_synastry,
    generate_report,
    personal_free_report,
    relationship_report,
    request_synastry,
)


router = APIRouter(prefix="/api", tags=["reports"])


@router.post("/matches/{match_id}/synastry-request")
def create_synastry_request(
    match_id: str,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> dict[str, str]:
    # 发起方身份取自令牌，不再由请求体自报。
    try:
        request_id = request_synastry(session, match_id, current_user.id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return {"request_id": request_id, "status": "pending_other_user"}


@router.post("/synastry-requests/{match_id}/accept")
def accept_synastry_request(
    match_id: str,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> dict[str, str]:
    # 真实对方接受：调用方身份取自令牌，必须是 match 成员，只替自己接受合盘。
    try:
        accept_synastry(session, match_id, current_user.id)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return {"status": "accepted"}


@router.post("/synastry-requests/{request_id}/demo-accept")
def accept_demo_synastry(
    request_id: str,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> dict[str, str]:
    # 调用方身份取自令牌；只有 match 成员能触发，且只替 demo 对方接受。
    try:
        demo_accept_synastry(session, request_id, current_user.id)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return {"status": "accepted"}


@router.get("/matches/{match_id}/relationship-report", response_model=ReportPayload)
def get_relationship_report(
    match_id: str,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> ReportPayload:
    # 查看者身份取自令牌，不再由查询参数自报。
    try:
        return relationship_report(session, match_id, current_user.id)
    except ConsentRequired as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        # 非成员或 match 不存在 → 404（修 #10：此前会 500）。
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.post("/demo-payments", response_model=DemoPaymentRead)
def make_demo_payment(
    payload: DemoPaymentRequest,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> DemoPaymentRead:
    # 付款人身份取自令牌，不再由请求体自报。
    try:
        payment = create_demo_payment(
            session, current_user.id, payload.report_type, payload.display_price_cents
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return DemoPaymentRead(payment_id=payment.id, status=payment.status, is_demo=True)


@router.get("/reports/personal/free", response_model=ReportPayload)
def get_personal_free_report(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> ReportPayload:
    # 免费个人报告（#17）：身份取自令牌，取该用户命盘生成 personality_report。
    # 注意：本路由必须注册在 /reports/personal/{report_type} 之前，
    # 否则 "free" 会被当作 report_type 落入付费分支。
    try:
        return personal_free_report(session, current_user)
    except ValueError as exc:
        # 用户尚无命盘 → 404。
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/reports/personal/{report_type}", response_model=ReportPayload)
def get_paid_report(
    report_type: str,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
) -> ReportPayload:
    # 用户身份取自令牌，不再由查询参数自报。
    try:
        return generate_report(
            report_type, {"user_id": current_user.id}, session=session
        )
    except LockedReport as exc:
        raise HTTPException(status_code=402, detail=str(exc)) from exc
    except ValueError as exc:
        # 未知 report_type 时 template_for 抛 ValueError（修 #11：此前会 500）。
        raise HTTPException(status_code=404, detail=str(exc)) from exc
