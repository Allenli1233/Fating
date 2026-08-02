# Fating · 五行有缘

基于八字五行关系进行匹配的**匿名社交 Web App**。用户先了解双方日主、五行关系与相处模式，在匿名聊天达到条件后逐步揭示资料。八字是文化破冰工具，不是确定性的命运结论。

🔗 **在线体验**：https://fating-5yj.pages.dev/
（免费档首次打开可能有几十秒冷启动，稍等或刷新即可）

## 核心体验

```text
出生信息 → 五行人格卡 → 相处模式 → 今日推荐 → 匿名聊天(消息解锁) → 资料揭晓 → 关系报告 / 隐私合盘
```

> 当前为可体验的产品原型：用户与**预置的剧情角色**匹配聊天，完整走通上述全流程。真人之间的实时互相匹配为后续迭代。

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | React + TypeScript + Vite（设计 1:1 还原 `fate-ui-demo` 原型） |
| 后端 | Python 3.12 · FastAPI · SQLAlchemy |
| 数据库 | 本地 SQLite / 生产 Postgres（Neon 或 Supabase） |
| 鉴权 | 无状态会话令牌（HMAC 签名，`Authorization: Bearer`） |
| 报告生成 | OpenAI 兼容 LLM（可选，失败/违禁词自动回退模板；带缓存与合规过滤） |
| 部署 | 前端 Cloudflare Pages · 后端 Render · 每次 push 自动部署 |

## 仓库结构（monorepo）

```
backend/          FastAPI 后端
  app/
    core/         配置、数据库、安全(令牌鉴权)
    models/       SQLAlchemy 实体
    modules/      auth · bazi · matching · conversation · reports · profile · points · social · demo
  tests/          pytest
frontend/         React + Vite 前端
  src/
    app/          路由与根组件
    components/    AppShell / Icon / CityPicker 等
    features/      landing · birth · profile · discovery · conversation · reports · points · moderation
    features/shared/relationshipData.ts   五行关系数据模型（雷达/维度/文案）
    styles/index.css   源自 fate-ui-demo 的设计系统
docs/             产品与技术文档、审查报告
fate-ui-demo/     高保真设计原型（不入仓库，仅本地设计参考）
DEPLOY.md         部署指南
```

## 本地开发

前置：Python 3.12、Node 18+。

### 后端

```bash
cd backend
python -m venv .venv && . .venv/Scripts/activate   # Windows；macOS/Linux: source .venv/bin/activate
pip install -e .
cp .env.example .env        # 按需填写；默认用本地 SQLite
uvicorn app.main:app --reload   # http://127.0.0.1:8000
```

首次启动后种一批演示候选人（需管理员令牌，默认 `dev-admin-token`）：

```bash
curl -X POST http://127.0.0.1:8000/api/demo/reset -H "X-Admin-Token: dev-admin-token"
```

### 前端

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173（默认调用本地 8000 后端）
```

## 测试与构建

```bash
# 后端
cd backend && python -m pytest -q

# 前端
cd frontend
npm run build               # tsc -b && vite build（生产构建，CI/部署同款命令）
npx vitest run              # 单元测试
```

> 前端提交前请跑 `npm run build`（不是 `tsc --noEmit`）——它是 Cloudflare 部署实际使用的命令。

## 部署

见 [`DEPLOY.md`](DEPLOY.md)。要点：一个 GitHub 仓库，Render 部署 `backend/`、Cloudflare Pages 部署 `frontend/`、Neon/Supabase 提供 Postgres；push 到 `master` 自动重新部署。生产需在平台配置环境变量：`DATABASE_URL`、`SECRET_KEY`、`ADMIN_TOKEN`、`CORS_ORIGINS`、`OPENAI_API_KEY`/`OPENAI_BASE_URL`/`OPENAI_MODEL`（前端另设 `VITE_API_BASE_URL`）。

## 进度

- ✅ **M1 安全底座**：会话令牌鉴权、越权/IDOR 修复、破坏性接口守卫
- ✅ **M2 核心机制**：有效消息计数、推荐轮换与每日额度、双向同意合盘
- ✅ **M3 内容**：LLM 接线（模板兜底）、免费/付费报告、积分兑换、20 型人格差异化
- ✅ **M4 合规**：举报 / 拉黑 / 结束匹配 / 继续认识
- ✅ **UI**：按 `fate-ui-demo` 原型忠实重建
- ⏳ 待办：合盘付费屏、真人之间实时匹配、出生数据加密存储、Alembic 迁移

## 文档

- 产品基线与技术设计：`docs/product/`
- 代码审查发现：`docs/reviews/`
- 上线差距分析：`docs/product/launch-readiness-gap.md`
- 部署指南：`DEPLOY.md`

---

> 娱乐与自我探索用途，不构成任何确定性的命运或关系结论。
