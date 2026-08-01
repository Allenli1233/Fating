# Fating Backend

FastAPI 后端核心纵向切片，支持从出生信息到匿名匹配、聊天解锁和隐私合盘的完整 Demo 流程。

## 环境

- Python 3.12
- 默认数据库：SQLite
- 默认模式：`DEMO_MODE=true`
- API 文档：`http://127.0.0.1:8000/docs`

## 安装和启动

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
python -m pytest -q
uvicorn app.main:app --reload
```

如果本机已有兼容的 Python 环境，也可以直接安装依赖并启动。

## 前端联调

默认允许以下开发地址跨域访问：

- `http://localhost:5173`
- `http://127.0.0.1:5173`
- `http://localhost:3000`
- `http://127.0.0.1:3000`

其他地址通过 `.env` 的 `CORS_ORIGINS` 配置。

## Demo 主流程

1. `POST /api/demo/reset`：重置并建立体验用户和六个虚拟候选人。
2. `POST /api/onboarding/birth-profile`：真太阳时校正、四柱、日主、强弱和 20 型人格。
3. `GET /api/recommendations/next?user_id=...`：返回匿名推荐和解释。
4. `POST /api/matches/{match_id}/conversation`：创建匿名会话。
5. `POST /api/conversations/{id}/messages`：发送消息并获得剧情机器人回复。
6. Demo 模式下双方累计 10 条有效消息触发 `full_reveal`。
7. `POST /api/matches/{match_id}/synastry-request`：申请隐私合盘。
8. `POST /api/synastry-requests/{id}/demo-accept`：虚拟对象同意。
9. `GET /api/matches/{match_id}/relationship-report`：读取双方共享报告。
10. `POST /api/demo-payments`：模拟解锁事业、财运或婚姻报告。

## 关键约束

- 匹配分只在服务端用于排序，不向客户端返回。
- 出生日期、准确时间和出生城市不会进入匿名公开资料。
- LLM 不参与四柱、日主、强弱或匹配分计算。
- 未配置 LLM 时，所有报告使用安全模板，完整 Demo 仍可运行。
- 模拟支付和自动同意只在 Demo 模式使用。

## 验证

```powershell
python -m pytest -q
python -m compileall app
```

