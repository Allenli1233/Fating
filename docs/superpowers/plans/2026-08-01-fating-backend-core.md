# Fating Backend Core Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个可通过 API 完成“出生信息 → 排盘人格 → 档案 → 推荐 → 剧情聊天 → 10 条解锁 → 隐私合盘 → 模拟报告解锁”的 FastAPI 后端纵向切片。

**Architecture:** 使用按业务能力拆分的 FastAPI 单体，每个模块包含 schemas、service 和 router；SQLAlchemy 负责持久化。排盘、匹配和消息有效性全部是确定性逻辑，LLM 仅位于可替换的内容服务之后，并由本地模板兜底。

**Tech Stack:** Python 3.12、FastAPI、Pydantic v2、SQLAlchemy 2.x、Alembic、SQLite、pytest、httpx、lunar-python 1.4.x。

## Global Constraints

- `DEMO_MODE=true` 时不依赖实时 LLM、真实支付或第三方 IM。
- 匹配权重固定为五行 45%、强弱互补 25%、模式偏好 20%、交友目的 10%。
- 用户侧 API 不返回内部匹配百分比。
- 正式解锁阶段为 10/20/40；Demo 模式第 10 条有效消息返回 `full_reveal`。
- 出生日期、准确时间和出生城市不得进入公开档案响应。
- LLM 不得计算或修改四柱、日主、强弱、关系类型和内部匹配分。
- 未知时辰只能首次确定性生成并保存，重复请求必须返回同一时间。
- 所有测试默认使用临时 SQLite 数据库，不访问网络。
- 当前沙箱读取仓库时需为每条 Git 命令添加 `-c safe.directory="C:/Users/liwen/Documents/五行有缘"`，不修改用户全局 Git 配置。

---

## Planned File Structure

```text
backend/
  pyproject.toml
  .env.example
  alembic.ini
  app/
    main.py
    core/config.py
    core/database.py
    core/errors.py
    models/base.py
    models/entities.py
    modules/bazi/{schemas.py,service.py,router.py,personality.py,templates.py}
    modules/profile/{schemas.py,service.py,router.py,completion.py}
    modules/matching/{schemas.py,service.py,router.py,rules.py}
    modules/conversation/{schemas.py,service.py,router.py,bot.py}
    modules/reports/{schemas.py,service.py,router.py,templates.py}
    modules/demo/{router.py,seed.py}
  tests/
    conftest.py
    test_health.py
    bazi/test_bazi_service.py
    profile/test_profile_completion.py
    matching/test_matching_rules.py
    conversation/test_reveal_progress.py
    reports/test_report_fallback.py
    api/test_demo_journey.py
```

## Task 1: FastAPI Application and Test Database

**Files:**
- Create: `backend/pyproject.toml`
- Create: `backend/.env.example`
- Create: `backend/app/main.py`
- Create: `backend/app/core/config.py`
- Create: `backend/app/core/database.py`
- Create: `backend/app/models/base.py`
- Create: `backend/tests/conftest.py`
- Create: `backend/tests/test_health.py`

**Interfaces:**
- Consumes: none.
- Produces: `app.main.app`, `core.database.get_session()`, `models.base.Base`.

- [ ] **Step 1: Write the failing health test**

```python
def test_health(client):
    response = client.get('/health')
    assert response.status_code == 200
    assert response.json() == {'status': 'ok', 'demo_mode': True}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend; pytest tests/test_health.py -v`  
Expected: FAIL because `app.main` does not exist.

- [ ] **Step 3: Add project dependencies and minimal app**

`pyproject.toml` must declare runtime dependencies `fastapi`, `uvicorn[standard]`, `pydantic-settings`, `sqlalchemy`, `alembic`, `lunar-python`; development dependencies `pytest`, `pytest-asyncio`, `httpx`.

```python
from fastapi import FastAPI
from app.core.config import settings

app = FastAPI(title='Fating API', version='0.1.0')

@app.get('/health')
def health() -> dict[str, object]:
    return {'status': 'ok', 'demo_mode': settings.demo_mode}
```

Use `Settings(demo_mode=True, database_url='sqlite:///./wuxing.db')` and a SQLAlchemy session dependency with `check_same_thread=False` for SQLite.

- [ ] **Step 4: Run the health test**

Run: `cd backend; pytest tests/test_health.py -v`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" add backend
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" commit -m "chore: bootstrap FastAPI backend"
```

## Task 2: Core Persistence Model and Demo Seeds

**Files:**
- Create: `backend/app/models/entities.py`
- Create: `backend/app/modules/demo/seed.py`
- Create: `backend/tests/test_models.py`

**Interfaces:**
- Consumes: `Base`, SQLAlchemy session.
- Produces: `User`, `BaziProfile`, `Match`, `Conversation`, `Message`, `Consent`, `GeneratedReport`, `CompletionReward`, `PointLedger`, `DemoPayment`; `seed_demo_users(session) -> list[User]`.

- [ ] **Step 1: Write a failing persistence test**

```python
def test_seed_creates_six_distinct_demo_users(db_session):
    users = seed_demo_users(db_session)
    assert len(users) >= 6
    assert {'wood', 'fire', 'earth', 'metal', 'water'} <= {
        user.bazi_profile.day_element for user in users
    }
```

- [ ] **Step 2: Run the model test**

Run: `cd backend; pytest tests/test_models.py -v`  
Expected: FAIL because entities and seed function are missing.

- [ ] **Step 3: Implement focused SQLAlchemy entities**

Use UUID strings as primary keys. Store private birth fields only on `BaziProfile`; never duplicate them on `User`. Use JSON columns for tags, visibility, four pillars, element distribution and report content. Add unique constraints for `(user_id, milestone)` on `CompletionReward` and `(input_hash, task_type, prompt_version)` on `GeneratedReport`.

```python
class BaziProfile(Base):
    __tablename__ = 'bazi_profiles'
    user_id: Mapped[str] = mapped_column(ForeignKey('users.id'), primary_key=True)
    birth_date: Mapped[str]
    resolved_birth_time: Mapped[str]
    birth_city: Mapped[str]
    time_accuracy: Mapped[str]
    four_pillars: Mapped[dict] = mapped_column(JSON)
    day_master: Mapped[str]
    day_element: Mapped[str]
    yin_yang: Mapped[str]
    strength_type: Mapped[str]
    five_elements: Mapped[dict] = mapped_column(JSON)
```

- [ ] **Step 4: Seed six fictional profiles**

Seed names and profiles must be visibly fictional and cover five elements plus both strength values. Include deterministic avatar asset keys, interests, relationship goals and relationship-mode preferences.

- [ ] **Step 5: Run model tests**

Run: `cd backend; pytest tests/test_models.py -v`  
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" add backend/app/models backend/app/modules/demo backend/tests/test_models.py
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" commit -m "feat: add core data model and demo users"
```

## Task 3: Deterministic Bazi and 20-Type Personality Service

**Files:**
- Create: `backend/app/modules/bazi/schemas.py`
- Create: `backend/app/modules/bazi/personality.py`
- Create: `backend/app/modules/bazi/templates.py`
- Create: `backend/app/modules/bazi/service.py`
- Create: `backend/app/modules/bazi/router.py`
- Create: `backend/tests/bazi/test_bazi_service.py`

**Interfaces:**
- Consumes: `BaziProfile`, settings.
- Produces: `resolve_birth_time(user_id, birth_date, period) -> ResolvedTime`; `calculate_chart(BirthInput) -> ChartResult`; `personality_for(day_master, strength_type) -> PersonalityProfile`.

- [ ] **Step 1: Write failing deterministic-time and personality tests**

```python
def test_unknown_time_is_deterministic():
    first = resolve_birth_time('user-1', date(1998, 4, 16), 'unknown')
    second = resolve_birth_time('user-1', date(1998, 4, 16), 'unknown')
    assert first == second
    assert first.accuracy == 'estimated'

@pytest.mark.parametrize('day_master,strength,expected', [
    ('甲', 'strong', '参天甲木'),
    ('癸', 'weak', '晨露癸水'),
])
def test_personality_mapping(day_master, strength, expected):
    assert personality_for(day_master, strength).name == expected
```

- [ ] **Step 2: Run the tests**

Run: `cd backend; pytest tests/bazi/test_bazi_service.py -v`  
Expected: FAIL because service functions do not exist.

- [ ] **Step 3: Implement deterministic time resolution**

Use SHA-256 of `user_id|birth_date|period`. Morning maps to 06:00–11:59, afternoon to 12:00–17:59, unknown to 00:00–23:59. Persisted values take precedence over regeneration.

```python
digest = hashlib.sha256(f'{user_id}|{birth_date}|{period}'.encode()).digest()
minute_offset = int.from_bytes(digest[:4], 'big') % minute_range
```

- [ ] **Step 4: Implement the Bazi adapter and 20 mappings**

Wrap `lunar-python` in one service function. Return four pillars, day master, yin/yang and five-element counts. Implement simplified strength calculation as a versioned rule function and include `calculation_version='hackathon-v1'`. Put all 20 display names and safe baseline descriptions in `templates.py`.

- [ ] **Step 5: Expose birth-profile API without public leakage**

`POST /api/onboarding/birth-profile` accepts date, exact time or period, city, latitude, longitude and gender. Response contains calculation results but never echoes exact birth location/time under a public-profile key.

- [ ] **Step 6: Run tests**

Run: `cd backend; pytest tests/bazi -v`  
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" add backend/app/modules/bazi backend/tests/bazi
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" commit -m "feat: add deterministic bazi personality engine"
```

## Task 4: Profile Completion, Visibility, Appeals, and Points

**Files:**
- Create: `backend/app/modules/profile/schemas.py`
- Create: `backend/app/modules/profile/completion.py`
- Create: `backend/app/modules/profile/service.py`
- Create: `backend/app/modules/profile/router.py`
- Create: `backend/tests/profile/test_profile_completion.py`

**Interfaces:**
- Consumes: `User`, `BaziProfile`, `CompletionReward`, `PointLedger`.
- Produces: `calculate_completion(ProfileSnapshot) -> CompletionResult`; `apply_milestone_rewards(session, user, completion) -> list[Reward]`.

- [ ] **Step 1: Write failing completion and reward tests**

```python
def test_hidden_field_counts_but_is_not_public():
    snapshot = complete_snapshot(education='本科', education_visible=False)
    result = calculate_completion(snapshot)
    assert result.score >= 5
    assert 'education' not in result.public_profile

def test_milestone_reward_cannot_repeat(db_session, user):
    first = apply_milestone_rewards(db_session, user, 80)
    second = apply_milestone_rewards(db_session, user, 80)
    assert sum(item.points for item in first) == 15
    assert second == []
```

- [ ] **Step 2: Run tests**

Run: `cd backend; pytest tests/profile/test_profile_completion.py -v`  
Expected: FAIL.

- [ ] **Step 3: Implement exact PRD weights**

Birth fields 20; base profile 25; relationship preference 20; self introduction 20; supplemental profile 15. Validate at least three unique interests for the 5-point interest reward. Calculate disclosure separately from completion.

- [ ] **Step 4: Implement reward ledger and appeals**

At first crossing of 50/80/100, award 5/10/20 points using unique milestone records. `POST /api/profile/change-appeals` stores requested private-field changes with status `pending`; it does not mutate `BaziProfile`. Provide a separate delete endpoint that clears private birth data.

- [ ] **Step 5: Run tests**

Run: `cd backend; pytest tests/profile -v`  
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" add backend/app/modules/profile backend/tests/profile
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" commit -m "feat: add profile completion visibility and points"
```

## Task 5: Explainable Matching Engine

**Files:**
- Create: `backend/app/modules/matching/schemas.py`
- Create: `backend/app/modules/matching/rules.py`
- Create: `backend/app/modules/matching/service.py`
- Create: `backend/app/modules/matching/router.py`
- Create: `backend/tests/matching/test_matching_rules.py`

**Interfaces:**
- Consumes: two `BaziProfile` objects plus goals and mode preferences.
- Produces: `score_candidate(viewer, candidate) -> InternalMatchResult`; `next_recommendation(session, user_id) -> PublicRecommendation`.

- [ ] **Step 1: Write failing formula and privacy tests**

```python
def test_weighted_total_uses_prd_weights():
    score = weighted_total(element=80, strength=60, mode=90, goal=100)
    assert score == pytest.approx(80 * .45 + 60 * .25 + 90 * .20 + 100 * .10)

def test_public_recommendation_hides_internal_score():
    payload = PublicRecommendation.from_internal(example_match()).model_dump()
    assert 'internal_match_score' not in payload
    assert len(payload['keywords']) == 3
```

- [ ] **Step 2: Run tests**

Run: `cd backend; pytest tests/matching/test_matching_rules.py -v`  
Expected: FAIL.

- [ ] **Step 3: Implement relation and scoring tables**

Represent generating and controlling cycles as immutable tables. Calculate directional relationships (`same`, `i_generate`, `generate_me`, `i_control`, `control_me`), then evaluate strength suitability, requested mode and goal compatibility. Store component scores and deterministic reasons.

- [ ] **Step 4: Implement recommendation endpoint**

Return anonymous element avatar, both day masters, relationship type, three keywords, safe reason, icebreaker and remaining daily opportunities. Do not return nickname, photo, profession, education, birth data or internal score before reveal.

- [ ] **Step 5: Run tests**

Run: `cd backend; pytest tests/matching -v`  
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" add backend/app/modules/matching backend/tests/matching
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" commit -m "feat: add explainable five-element matching"
```

## Task 6: Scripted Conversation and Reveal Progress

**Files:**
- Create: `backend/app/modules/conversation/schemas.py`
- Create: `backend/app/modules/conversation/bot.py`
- Create: `backend/app/modules/conversation/service.py`
- Create: `backend/app/modules/conversation/router.py`
- Create: `backend/tests/conversation/test_reveal_progress.py`

**Interfaces:**
- Consumes: `Match`, `Conversation`, `Message`, candidate script.
- Produces: `is_valid_message(previous, current) -> bool`; `reveal_stage(valid_count, demo_mode) -> str`; `scripted_reply(character_key, text, cursor) -> BotReply`.

- [ ] **Step 1: Write failing validity and reveal tests**

```python
def test_repeated_content_does_not_advance():
    assert is_valid_message(['你好呀'], '你好呀') is False

@pytest.mark.parametrize('count,mode,expected', [
    (9, True, 'anonymous'), (10, True, 'full_reveal'),
    (10, False, 'nickname'), (20, False, 'interests'),
    (40, False, 'full_reveal'),
])
def test_reveal_stages(count, mode, expected):
    assert reveal_stage(count, mode) == expected
```

- [ ] **Step 2: Run tests**

Run: `cd backend; pytest tests/conversation/test_reveal_progress.py -v`  
Expected: FAIL.

- [ ] **Step 3: Implement message validity and bot scripts**

Reject blank, system, exact repeated and single-symbol messages. Require both sides to have sent at least one valid message before any reveal. Match bot replies by safe keyword lists; otherwise advance through a fixed script. Return `typing_delay_ms` between 600 and 1200 using a deterministic hash.

- [ ] **Step 4: Implement conversation endpoints**

Posting a user message stores it, returns validity/progress, creates a bot reply in Demo mode and returns newly unlocked public fields. Before `full_reveal`, the public-profile endpoint must return 403. Ending a match hides unrevealed fields and marks the conversation ended.

- [ ] **Step 5: Run tests**

Run: `cd backend; pytest tests/conversation -v`  
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" add backend/app/modules/conversation backend/tests/conversation
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" commit -m "feat: add scripted chat and reveal progression"
```

## Task 7: Safe Report Service, Consent, and Demo Payment

**Files:**
- Create: `backend/app/modules/reports/schemas.py`
- Create: `backend/app/modules/reports/templates.py`
- Create: `backend/app/modules/reports/service.py`
- Create: `backend/app/modules/reports/router.py`
- Create: `backend/tests/reports/test_report_fallback.py`

**Interfaces:**
- Consumes: deterministic chart/match facts and consent/payment state.
- Produces: `generate_report(task_type, facts) -> ReportPayload`; `relationship_report(match_id, viewer_id) -> ReportPayload`.

- [ ] **Step 1: Write failing fallback and consent tests**

```python
def test_timeout_returns_template(fake_llm_timeout):
    report = generate_report('personality_report', PERSONALITY_FACTS)
    assert report.source == 'template'
    assert report.content['personality_name'] == PERSONALITY_FACTS['personality_name']

def test_relationship_report_requires_both_consents(service, match):
    with pytest.raises(ConsentRequired):
        service.relationship_report(match.id, match.user_a)
```

- [ ] **Step 2: Run tests**

Run: `cd backend; pytest tests/reports/test_report_fallback.py -v`  
Expected: FAIL.

- [ ] **Step 3: Implement typed report tasks and templates**

Support `personality_report`, `career_report`, `wealth_report`, `marriage_report`, `match_interpretation`, `icebreaker`, `relationship_report`. Validate structured output with Pydantic. Preserve deterministic fact fields from input even if an LLM response differs. Reject banned deterministic claims and use the matching local template.

- [ ] **Step 4: Implement caching, consent and payment gates**

Hash canonical facts JSON plus task and prompt version. Cache all successful and fallback reports. Relationship reports require both consent records; Demo mode may create candidate consent through `/demo-accept`. Locked individual reports require a successful `DemoPayment`, explicitly labeled `is_demo=True`.

- [ ] **Step 5: Run tests**

Run: `cd backend; pytest tests/reports -v`  
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" add backend/app/modules/reports backend/tests/reports
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" commit -m "feat: add safe cached reports and demo unlocks"
```

## Task 8: End-to-End Demo Journey and API Documentation

**Files:**
- Modify: `backend/app/main.py`
- Create: `backend/app/modules/demo/router.py`
- Create: `backend/tests/api/test_demo_journey.py`
- Create: `backend/README.md`

**Interfaces:**
- Consumes: routers and services from Tasks 1–7.
- Produces: complete API application and reproducible demo reset endpoint available only in Demo mode.

- [ ] **Step 1: Write the failing end-to-end test**

```python
def test_complete_demo_journey(client):
    user = client.post('/api/demo/reset').json()['user']
    chart = client.post('/api/onboarding/birth-profile', json=birth_payload(user['id'])).json()
    assert chart['personality']['name']
    recommendation = client.get('/api/recommendations/next').json()
    conversation = client.post(f"/api/matches/{recommendation['match_id']}/conversation").json()
    for index in range(10):
        result = client.post(
            f"/api/conversations/{conversation['id']}/messages",
            json={'text': f'这是第{index + 1}条有效消息'},
        ).json()
    assert result['reveal_stage'] == 'full_reveal'
    request_id = client.post(
        f"/api/matches/{recommendation['match_id']}/synastry-request"
    ).json()['request_id']
    client.post(f"/api/synastry-requests/{request_id}/demo-accept")
    report = client.get(f"/api/matches/{recommendation['match_id']}/relationship-report")
    assert report.status_code == 200
```

- [ ] **Step 2: Run the end-to-end test**

Run: `cd backend; pytest tests/api/test_demo_journey.py -v`  
Expected: FAIL until all routers are registered and authentication fixture behavior is wired.

- [ ] **Step 3: Register routers and Demo reset**

Register routers under `/api`. The reset endpoint must only work when `DEMO_MODE=true`; it recreates one active viewer, seeds candidates and clears only demo-tagged rows.

- [ ] **Step 4: Write run instructions**

Document exact commands:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
pytest -q
uvicorn app.main:app --reload
```

Include Swagger URL `http://127.0.0.1:8000/docs`, Demo reset instructions and the three-minute endpoint sequence.

- [ ] **Step 5: Run full verification**

Run: `cd backend; pytest -q`  
Expected: all tests PASS.  
Run: `cd backend; python -m compileall app`  
Expected: compilation completes without errors.

- [ ] **Step 6: Commit**

```bash
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" add backend
git -c safe.directory="C:/Users/liwen/Documents/五行有缘" commit -m "feat: complete hackathon backend demo journey"
```

## Plan Completion Criteria

- All unit and API tests pass offline.
- Demo reset produces at least six fictional candidates covering all five elements.
- The entire API journey succeeds without an LLM key.
- Private birth fields never appear in anonymous/public profile payloads.
- Matching output contains explanation but no public internal score.
- Ten valid Demo messages produce `full_reveal`.
- Relationship report is inaccessible before consent and available after Demo consent.
- Locked personal reports require explicitly simulated payment.
