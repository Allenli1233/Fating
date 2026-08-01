# Fating 整体代码审查 · 完整发现清单

> 生成日期：2026-08-02　方法：多智能体审查（6 维度并行发现 → 逐维度对抗式验证 → 汇总）
> 范围：主后端 `backend/`、前端 `.worktrees/frontend-foundation/frontend/`、worktree 后端、产品/技术文档
> 结果：验证后保留 **38 条**（0 条被驳回）。严重度分布：Critical 1 / High 6 / Medium 13 / Low 18
> 判定含义：`confirmed` 已核对代码确凿；`plausible` 缺口属实但复现依赖特定条件

## 本次会话已处理

| 原编号 | 问题 | 处理 |
|---|---|---|
| C1 | 前端调后端不存在的 `PUT /api/profile/{id}`，主流程卡死 | ✅ 已把 PUT 端点 + `ProfileUpdate`/`UserProfileRead` schema + `update_user_profile` service 移植进主后端 `backend/app/modules/profile/`，并加了 3 个测试 |
| H3 | 相处模式 `resonant` 与规则 `resonance` 不一致，20% 权重失效 | ✅ 已统一为 `resonance`（主后端新 schema、worktree 前端 `api.ts`+`ProfilePreferencesPage.tsx`、worktree 后端 schema 及其测试） |
| H6 | 主后端与 worktree 后端分叉，主后端缺 PUT | ⚠️ 部分：PUT 能力已移植回主后端；两份后端的正式合并（合并 `codex/frontend-foundation` 分支）仍待做 |

---

## 一览表

| # | 严重度 | 维度 | 标题 | 位置 | 判定 |
|---|---|---|---|---|---|
| 1 | 🔴Critical | frontend | 偏好页调用不存在的 `PUT /api/profile/{id}`，onboarding 第2步中断 | frontend/features/profile/api.ts:21 | confirmed ✅已修 |
| 2 | 🟠High | security | 全站无鉴权，调用方自报 user_id 即被信任 | backend/app/main.py:31 | confirmed |
| 3 | 🟠High | privacy | IDOR：会话资料接口缺成员校验，凭 conversation_id 读对方 PII | conversation/service.py:131 | confirmed |
| 4 | 🟠High | correctness | 相处模式 `resonant` 与 `resonance` 不一致，20% 权重失效 | profile/schemas.py:52 | confirmed ✅已修 |
| 5 | 🟠High | test-coverage | 匹配核心算分 `score_pair`/`_strength_score` 无单测 | tests/matching/test_matching_rules.py | confirmed |
| 6 | 🟠High | test-coverage | 报告合规兜底（违禁词过滤）与 LLM 成功路径无测试 | tests/reports/test_report_fallback.py | confirmed |
| 7 | 🟠High | architecture | 主后端与 worktree 后端分叉，主后端缺 PUT | profile/router.py:10 | confirmed ⚠️部分修 |
| 8 | 🟡Medium | security | 未鉴权破坏性后门 `POST /api/demo/reset` 可清空全库 | demo/router.py:26 | confirmed |
| 9 | 🟡Medium | privacy | 匿名推荐卡片泄露候选真实 user_id | matching/schemas.py:18 | confirmed |
| 10 | 🟡Medium | correctness | relationship-report 未捕获 ValueError，match 不存在返回 500 | reports/router.py:52 | confirmed |
| 11 | 🟡Medium | correctness | get_paid_report 未知 report_type 触发 ValueError → 500 | reports/router.py:78 | confirmed |
| 12 | 🟡Medium | data-model | next_recommendation 每次新建 Match、无去重/无唯一约束 | matching/service.py:44 | confirmed |
| 13 | 🟡Medium | correctness | 有效消息计数把机器人回复计入、防刷屏被绕过 | conversation/service.py:114 | confirmed |
| 14 | 🟡Medium | correctness | 「换一个人」恒返回同一候选并重复建 Match | matching/service.py:43 | confirmed |
| 15 | 🟡Medium | correctness | 交友目的词表用户侧与种子不一致，goal 维度除 friends 外恒不匹配 | profile/schemas.py:51 | confirmed |
| 16 | 🟡Medium | docs-mismatch | 技术设计§6 多个接口未实现或方法不符 | conversation/router.py:9 | confirmed |
| 17 | 🟡Medium | correctness | 免费个人报告无专用端点，未知类型触发 500 | reports/service.py:54 | confirmed |
| 18 | 🟡Medium | docs-mismatch | 有效消息计数偏离文档：bot 无条件计数、both_spoke 恒 True | conversation/service.py:114 | confirmed |
| 19 | 🟡Medium | correctness | 「换一个人」与 matrix「顺序取下一个」不符 | matching/service.py:43 | confirmed |
| 20 | 🟡Medium | test-coverage | 揭晓门控 `_unlocked_profile` 无测试（隐私分级） | tests/conversation/test_reveal_progress.py | confirmed |
| 21 | 🟡Medium | test-coverage | bazi 出生时间 morning/afternoon 分支与异常路径未测 | tests/bazi/test_bazi_service.py:10 | confirmed |
| 22 | 🟡Medium | test-coverage | 命盘强弱判定与真太阳时断言过弱 | tests/bazi/test_bazi_service.py:38 | confirmed |
| 23 | 🟡Medium | test-coverage | 前端页面测试全是 happy path，缺错误/失败态与 402 付费流 | frontend/features/birth/BirthPage.test.tsx | confirmed |
| 24 | ⚪Low | correctness | 资料完整度把单一去重字符串判为未完成（gender=男/女） | profile/completion.py:31 | confirmed |
| 25 | ⚪Low | correctness | reveal 状态机 both_spoke 硬编码 True，continue 字段闲置 | conversation/service.py:116 | confirmed |
| 26 | ⚪Low | correctness | remaining_daily_opportunities 硬编码 9 | matching/service.py:68 | confirmed |
| 27 | ⚪Low | correctness | 报告缓存并发写入可能触发唯一约束冲突 → 500 | reports/service.py:104 | plausible |
| 28 | ⚪Low | authorization | demo-accept 可代任意 demo 用户同意合盘；申诉不校验归属 | reports/service.py:141 | confirmed |
| 29 | ⚪Low | architecture | 积分/奖励与会话过期字段定义了但从未接入（死功能） | profile/service.py:20 | confirmed |
| 30 | ⚪Low | architecture | bazi 路由直接在 router 内持久化，破坏分层一致性 | bazi/router.py:21 | plausible |
| 31 | ⚪Low | data-model | datetime 列时区标注不一致，naive 列被写入 tz-aware 值 | models/entities.py:94 | confirmed |
| 32 | ⚪Low | data-model | 外键级联策略不统一，Match 等 FK 无 ondelete | models/entities.py:70 | confirmed |
| 33 | ⚪Low | test-coverage | 揭晓状态机前端只测 full_reveal 跳变，中间阶段未覆盖 | frontend .../ConversationPage.test.tsx | confirmed |
| 34 | ⚪Low | test-coverage | 机器人回复兜底/游标推进与默认剧本未测 | tests/conversation/test_reveal_progress.py:35 | confirmed |
| 35 | ⚪Low | api-integration | DiscoverPage「换一个」每次返回同一人，按钮无效 | frontend .../DiscoverPage.tsx:95 | confirmed |
| 36 | ⚪Low | frontend | DiscoverPage 缺 user-id 时永久加载、无错误/空状态 | frontend .../DiscoverPage.tsx:35 | confirmed |
| 37 | ⚪Low | frontend | 聊天页刷新后进度/揭晓状态回退（快照恒初始值） | frontend .../ConversationPage.tsx:14 | confirmed |
| 38 | ⚪Low | docs-mismatch | 聊天页「聊满 10 条有效消息」文案与实际口径不一致 | frontend .../ConversationPage.tsx:38 | confirmed |
| 39 | ⚪Low | correctness | 多处直接 JSON.parse sessionStorage，损坏时渲染崩溃（无 ErrorBoundary） | frontend .../RevealPage.tsx:8 | confirmed |
| 40 | ⚪Low | security | 真实 OpenAI 兼容 API Key 明文写在 backend/.env | backend/.env:4 | plausible |
| 41 | ⚪Low | docs-mismatch | 举报/拉黑/结束匹配/联系人无后端落地，缺 blocks/reports_abuse 模型 | models/entities.py | confirmed |
| 42 | ⚪Low | docs-mismatch | 剧情机器人仅 wood-forest 有脚本，其余 5 候选全落 default | conversation/bot.py:12 | confirmed |
| 43 | ⚪Low | docs-mismatch | 报告缓存键缺 chart_version，个人报告无法随命盘失效 | reports/service.py:28 | confirmed |
| 44 | ⚪Low | docs-mismatch | 20 型人格退化为按 5 元素共享摘要，缺关系能量/沟通建议 | bazi/personality.py:13 | confirmed |
| 45 | ⚪Low | docs-mismatch | 前端缺多个 P0 页面（主页、付费报告、积分、举报拉黑） | frontend/app/router.tsx:13 | confirmed |

> 表内编号为文档呈现序号；条目总数为 38（部分同一根因在不同维度各记一条，如 #13/#18 有效消息计数、#14/#19/#35 换一个人）。

---

## 详细条目

### 安全与隐私

**#2 [High] 全站无身份认证** — `backend/app/main.py:31`
全 API 无登录/令牌/会话，每个接口从 Query/body 读 `user_id`/`viewer_id`/`sender_id` 当身份，service 层校验只核对自报 id 是否属于该 match，攻击者填受害者 id 即通过。这是 IDOR、代人同意、身份冒充一系列问题的总根因。
**建议**：引入不可伪造的会话令牌并在受保护接口校验；若暂作 demo 取舍，必须在文档显著标注「无鉴权、勿上生产」。

**#3 [High] IDOR：会话资料接口缺成员校验** — `conversation/service.py:131`
`public_candidate_profile` 只校验 `reveal_stage=='full_reveal'`，不校验 `viewer_id` 是否属于该 match；`_candidate_for` 对任意非 user_a 的字符串都返回 user_a 完整资料（昵称/兴趣/头像/城市）。与同文件 `post_message` 的成员校验明显不一致，属真实 PII 越权读取。
**建议**：补上与 `post_message` 一致的成员校验（`viewer_id not in {user_a_id,user_b_id}` → 抛 PermissionError）；匿名阶段不返回真实 user_id，改用与 match 绑定的一次性不透明 token。

**#8 [Medium] 未鉴权破坏性后门 `/api/demo/reset`** — `demo/router.py:26`
无鉴权，仅由 `demo_mode` 控制，而 `demo_mode` 默认 True、`.env` 设 `DEMO_MODE=true`；逐表 delete 后重新播种，任何知道路径者可一键清空全库。
**建议**：加共享密钥/管理口令校验，或上线前确保 `demo_mode` 关闭；文档标注其破坏性。

**#9 [Medium] 匿名推荐卡片泄露真实 user_id** — `matching/schemas.py:18`
`PublicRecommendation.candidate_id` 即候选真实数据库 user_id。可跨匹配关联同一人，且在无鉴权前提下提供可用于冒充/查询其他接口的稳定标识。
**建议**：匿名阶段用与 match 绑定的一次性不透明 token/别名替代，reveal 后再映射。

**#28 [Low] demo-accept 越权 + 申诉不校验归属** — `reports/service.py:141`
`demo_accept_synastry` 只要目标 `user.is_demo` 即代其接受 Consent；`create_change_appeal` 直接用请求体 user_id 建单，不校验调用方归属。均为写副作用非 PII 泄露，限 demo 用户。
**建议**：生产环境将 user_id 替换为会话身份并校验归属。

**#40 [Low·plausible] 真实 API Key 明文在 backend/.env** — `backend/.env:4`
`.env` 含真实形态 `OPENAI_API_KEY`。已核实：未提交进 git（`.gitignore` 含 `.env`，仅 `.env.example` 被跟踪）、代码当前未读取该字段（LLM 分支未接线），暴露面仅限本地磁盘访问者。
**建议**：仍应轮换该 key；密钥改由运行环境注入。

### 正确性 · 业务逻辑

**#13/#18 [Medium] 有效消息计数把机器人回复无条件计入** — `conversation/service.py:114`
用户消息仅在有效时 `+1`，但机器人回复无条件 `valid_message_count += 1`，且 `reveal_stage` 恒以 `both_spoke=True` 调用。用户连发无效/刷屏消息，仅靠机器人计数约 9~10 轮即触发 full_reveal，防刷屏被绕过。与 PRD「有效消息须双方分别发送、重复刷屏不计数」冲突。
**建议**：揭示进度只统计双方有效用户消息，机器人回复不计入；`both_spoke` 基于两侧各自有效发言真实计算，接入 `user_a_continue`/`user_b_continue`。

**#14/#19/#35 [Medium] 「换一个人」恒返回同一候选并重复建 Match** — `matching/service.py:43`
`max(ranked, key=(score,id))` 取同一候选、不排除已推荐/已匹配对象、无随机；每次无条件新建 Match（表无唯一约束）堆积脏数据；`remaining` 硬编码 9。与 matrix「从预置池顺序取下一个」不符，前端按钮体感失灵。
**建议**：记录已推荐候选按游标取下一个；插入前查同对 Match 或加 `(user_a_id,user_b_id)` 唯一约束；`remaining` 改真实计数。

**#15 [Medium] 交友目的词表分叉** — `profile/schemas.py:51`
用户侧 `{friends,local,emotional,romance}` 与候选种子 `{friends,love,partner,sharing}` 仅 `friends` 交集；`goal_score=100 if equal else 55`，故除 friends 外 10% 维度恒判 55、基本失效。
**建议**：统一交友目的枚举（用户侧与种子共用一套），覆盖命中/未命中测试。

**#10 [Medium] relationship-report 未捕获 ValueError → 500** — `reports/router.py:52`
try 只捕获 `ConsentRequired`（→403），`relationship_report()` 在 match 不存在/viewer 不属于时抛 `ValueError`，无人捕获、无全局处理器 → 500。其他路由都把 ValueError 映射为 404/422，破坏一致性。
**建议**：捕获 ValueError 抛 404，或在 main.py 注册统一 `ValueError→404` 处理器。

**#11 [Medium] get_paid_report 未知 report_type → 500** — `reports/router.py:78`
只捕获 `LockedReport`（→402）；未知非锁定类型走 `template_for()` 抛 `ValueError('unsupported report task')` 未捕获 → 500。
**建议**：路由捕获 ValueError 返回 404/422，或入口对 task_type 白名单校验。

**#17 [Medium] 免费个人报告无专用端点** — `reports/service.py:54`
matrix 标「完整可读」、技术设计§6 有 `GET /api/reports/personal/free`，但无该端点、前端也不调用。（补：`personality_report` 非锁定，经通用路由可返回人格模板，但无「免费」专用端点/预览。）
**建议**：新增免费报告端点并在通用路由捕获 ValueError。

**#24 [Low] 完整度把单一去重字符串判为未完成** — `profile/completion.py:31`
`len(set(value.strip())) > 1` 要求 ≥2 个不同字符，中文单字 gender「男」/「女」set 长度为 1 恒判未完成。当前前端传 `female`/`male`（多字符）未触发，属潜在缺陷。
**建议**：枚举字段判非空即可，去重规则限定到 bio/headline 等长文本。

**#25 [Low] both_spoke 硬编码 True、continue 字段闲置** — `conversation/service.py:116`
见 #13；`user_a_continue`/`user_b_continue` 全库无读写。demo 机器人必回复故实际影响有限。

**#26 [Low] remaining 硬编码 9** — `matching/service.py:68`
`remaining=9` 为常量，不递减、无每日额度校验。属可接受 demo 取舍。

**#27 [Low·plausible] 报告缓存并发写入 IntegrityError → 500** — `reports/service.py:104`
先查缓存未命中则 insert，无 try/except；两个相同请求并发时第二个 commit 触发 `IntegrityError`。SQLite 写串行化 + demo 低并发故不易复现，但防护缺失确凿。
**建议**：insert commit 捕获 IntegrityError，回滚后按 hash 重读返回。

**#39 [Low] 直接 JSON.parse sessionStorage 无兜底** — `frontend RevealPage.tsx:8` 等
`RevealPage`/`ConversationPage`/`ChartResultPage` 直接 `JSON.parse`，数据损坏时渲染路径抛异常；`providers.tsx` 无 ErrorBoundary → 白屏。自写数据损坏概率低。
**建议**：封装安全解析工具，或加 ErrorBoundary 兜底。

### 架构 · 数据模型

**#12 [Medium] Match 无去重/无唯一约束** — `matching/service.py:44` / `entities.py`
见 #14；Match 表无 `(user_a_id,user_b_id)` 唯一约束（对比 Consent/GeneratedReport/CompletionReward 都有），反复调用堆积重复 Match。
**建议**：插入前查重或加唯一约束并 upsert。

**#29 [Low] 死功能：积分/奖励/会话过期** — `profile/service.py:20`
`apply_milestone_rewards`（及 CompletionReward/PointLedger/points_balance 写入）只在测试中被调用，无 router 引用；`/completion` 无状态不落库。`expires_at`/`user_a_continue`/`user_b_continue` 全程无读写。
**建议**：把奖励/续聊/过期接到路由，或删除未使用字段避免误导。

**#30 [Low·plausible] bazi 路由内直接持久化** — `bazi/router.py:21`
`create_birth_profile` 在 router 里 `session.get/add/commit`，而其他模块把持久化收敛在 service 层，分层不一致。属风格问题，不致数据不一致。
**建议**：把 BaziProfile upsert 下沉到 service。

**#31 [Low] datetime 时区标注不一致** — `entities.py:94`
Match/Message/PointLedger 用 `DateTime(timezone=True)`，而 `Conversation.expires_at`/`Consent.decided_at` 用裸 `DateTime`，却被写入 tz-aware 的 `utc_now()`。SQLite 无碍，迁移 Postgres 会 TypeError/时区错乱。
**建议**：所有存 UTC 时刻的列统一 `DateTime(timezone=True)`。

**#32 [Low] 外键级联策略不统一** — `entities.py:70`
仅 `BaziProfile.user_id` 有 `ondelete='CASCADE'`，Match/Consent/DemoPayment 等对 users/matches 的 FK 均无；demo/reset 靠手工删除顺序规避。SQLite 默认不启用外键，风险主要在 Postgres。
**建议**：面向 users/matches 的 FK 统一补 `ondelete='CASCADE'`，reset 不依赖手工顺序。

### 测试覆盖

**#5 [High] 匹配核心算分无单测** — `tests/matching/test_matching_rules.py`
仅覆盖 `weighted_total`/`relationship_between`/`from_internal`；真正合成推荐的 `score_pair`/`_strength_score`、mode/goal 门控无断言，demo journey 也不校验分值。公式/阈值写错无法被发现。
**建议**：`score_pair` 参数化断言四维分值与 `internal_match_score`；单独覆盖 `_strength_score` weak/strong 两表、跨强弱 +5、`min(100)` 截断。

**#6 [High] 报告合规兜底与 LLM 成功路径无测试** — `tests/reports/test_report_fallback.py`
只测了 `TimeoutError`；`_is_safe()` 命中 BANNED_PHRASES（克妻/克夫/命中注定）→模板兜底这条合规红线路径、`source=='llm'` 成功路径均无测试。
**建议**：新增含违禁词 dict 断言 `source=='template'`；合法 dict 断言 `source=='llm'`；覆盖非 dict 输入兜底。

**#20 [Medium] `_unlocked_profile` 无测试（隐私分级）** — `tests/conversation/test_reveal_progress.py`
决定每阶段暴露哪些字段的函数无单测，放错会泄露用户不愿公开字段。
**建议**：断言 anonymous 返回 None、nickname 阶段仅昵称、visibility=False 时对应字段隐藏。

**#21 [Medium] bazi 时间估算分支/异常未测** — `tests/bazi/test_bazi_service.py:10`
`resolve_birth_time` 的 morning/afternoon 估算区间、非法 period 与缺 exact_time 的 ValueError 均无测试。
**建议**：断言 morning/afternoon accuracy=='estimated' 且落在预期区间；`pytest.raises` 覆盖异常。

**#22 [Medium] 命盘强弱/真太阳时断言过弱** — `tests/bazi/test_bazi_service.py:38`
唯一整链路测试全是集合成员式弱断言，不校验对给定输入是否算对，公式符号写反也能通过。
**建议**：对已知生辰 pin 住 four_pillars/day_master/strength_type 与真太阳时偏移；加 `_strength` supportive=3/4 边界。

**#23 [Medium] 前端测试全 happy path** — `frontend BirthPage.test.tsx`
所有页面测试只 mock 成功；无错误态渲染测试；RelationshipReportPage/RevealPage/ChartResultPage 无测试文件。
**建议**：补提交失败/缺字段显示错误、fetch reject 兜底 UI、关键屏基本渲染与错误态。

**#33 [Low] 前端揭晓中间阶段未测** — `frontend ConversationPage.test.tsx`
只测 full_reveal 跳变，nickname/interests 中间阶段渲染未覆盖。

**#34 [Low] 机器人兜底/游标/默认剧本未测** — `tests/conversation/test_reveal_progress.py:35`
只测命中关键词一条；cursor 兜底、next_cursor 推进、未知 character_key 落 default 未测。

### 与文档一致性

**#16 [Medium] 技术设计§6 多接口未实现/方法不符** — 两份后端均缺
缺失：`GET /api/bazi/me`、`GET /api/reports/personal/free`、`.../{type}/preview`、`POST /api/points/redeem`、`PUT /api/preferences/relationship-mode`、`GET /api/conversations/{id}`、`.../continue`、`.../end`、`POST /api/users/{id}/block`、`.../report`；且文档 `GET /api/profile/completion` 实为 POST、`PATCH /api/profile` 实为 PUT。
**建议**：补齐 P0 端点，或在文档标注为「未进入首轮实现」。

**#41 [Low] 举报/拉黑/结束匹配/联系人无落地** — `entities.py`
技术设计§4 列出 blocks/reports_abuse 表、§3.8 承诺最小状态写入，实际无表、无端点；`user_a_continue`/`user_b_continue`/`expires_at` 无写入路径。
**建议**：补最小状态写入端点与模型，或文档标注「前端占位/未落库」。

**#42 [Low] 剧情机器人仅 1 个候选有脚本** — `conversation/bot.py:12`
`SCRIPTS` 只定义 `wood-forest`+`default`，另 5 个种子候选全落 default，口吻雷同。
**建议**：为其余角色补脚本，或按五行元素选脚本。

**#43 [Low] 报告缓存键缺 chart_version** — `reports/service.py:28`
按 `input_hash(facts)+task_type+prompt_version` 缓存，个人报告 facts 仅 `{user_id}`；用户改命盘 user_id 不变 → 命中旧缓存不更新。与技术设计§3.3「chart_version+prompt_version+task_type」不符。
**建议**：将 chart_version（或命盘字段哈希）纳入缓存键。

**#44 [Low] 20 型人格退化为 5 元素共享摘要** — `bazi/personality.py:13`
`summary` 按日主五行共享（仅 5 条），同元素强/弱两型摘要相同，缺 PRD 4.2 要求的「关系能量+沟通注意事项」。
**建议**：按（日主×强弱）提供 20 条差异化摘要，或补 relationship_energy/communication_tip。

**#45 [Low] 前端缺多个 P0 页面** — `frontend/app/router.tsx:13`
缺：解锁后个人主页、锁定/付费报告页、积分与完成度页、举报/拉黑/结束匹配入口；`/matches/:matchId` 为占位；揭晓后直接进合盘、跳过「主页」。
**建议**：补齐 P0 页面以匹配三分钟脚本，或文档标注当前覆盖范围。

**#38 [Low] 聊天页文案与计数口径不一致** — `frontend ConversationPage.tsx:38`
UI 提示「聊满 10 条有效消息」且显示 `{count}/10`，但每轮用户+bot 各 +1，用户约 5 条即解锁，易被理解为需用户单方发 10 条。
**建议**：改为「你来我往聊满约 10 条」或进度条呈现。

**#36 [Low] DiscoverPage 缺 user-id 永久加载** — `frontend DiscoverPage.tsx:35`
初始 effect 中 `if(!userId) return` 既不 setBusy(false) 也不 setError，一直显示 loading，无重试入口（loadRecommendation 有正确处理但初始 effect 遗漏）。
**建议**：初始分支同样 setBusy(false)+setError。

**#37 [Low] 聊天页刷新后进度回退** — `frontend ConversationPage.tsx:14`
count/stage 由 sessionStorage 快照（恒 valid_message_count=0、anonymous）初始化，进度只存组件 state 从不回写；刷新后进度归零、揭晓横幅消失、消息丢失。
**建议**：sendMessage 成功后回写快照，或挂载时用 conversationId 拉后端状态。
