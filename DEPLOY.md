# Fating 部署指南（$0 起步）

一个 GitHub 仓库(monorepo)：`backend/`(FastAPI) 由 Render 部署，`frontend/`(Vite) 由 Cloudflare Pages 部署，数据库用 Neon / Supabase 免费 Postgres。每次 push 到 `master` 自动重新部署。

## 1. 数据库 · Neon（或 Supabase）
1. 建一个 Postgres 项目，复制连接串（形如 `postgresql://user:pass@host/db?sslmode=require`）。
2. 无需改连接串格式：后端会自动把 `postgresql://` 转成 psycopg 驱动。

## 2. 后端 · Render（免费 Web Service）
连接本仓库，设置：
- Root Directory：`backend`
- 环境：Docker（用仓库内 `backend/Dockerfile`）或原生 Python
  - 原生 Build：`pip install .`　Start：`uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- 环境变量：
  - `DATABASE_URL` = Neon 连接串
  - `SECRET_KEY` = 随机长字符串（会话令牌签名）
  - `ADMIN_TOKEN` = 随机长字符串（保护 /api/demo/reset）
  - `CORS_ORIGINS` = `["https://<你的-pages-域名>"]`
  - `DEMO_MODE` = `true`（演示用；纯生产可设 false）
- 部署后记下后端网址，如 `https://fating-api.onrender.com`
- 首次上线后种子一次候选人：
  `curl -X POST https://<后端网址>/api/demo/reset -H "X-Admin-Token: <你的 ADMIN_TOKEN>"`

## 3. 前端 · Cloudflare Pages（免费）
连接同一仓库，设置：
- Root Directory：`frontend`
- Build Command：`npm run build`　Build output：`dist`
- 环境变量：`VITE_API_BASE_URL` = 上一步的后端网址
- 部署后得到公开链接，如 `https://fating.pages.dev` —— 任何人打开即可使用。

## 4. 上线后加固（建议紧接着做）
- 用强随机值覆盖 `SECRET_KEY` / `ADMIN_TOKEN`。
- 出生数据字段级加密、Alembic 迁移（当前用 create_all 自动建表）。
- 免费档冷启动：演示前先访问一次"热身"。
