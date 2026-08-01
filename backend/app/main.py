from fastapi import FastAPI

from app.core.config import settings
from app.modules.bazi.router import router as bazi_router
from app.modules.profile.router import router as profile_router
from app.modules.matching.router import router as matching_router
from app.modules.conversation.router import router as conversation_router
from app.modules.reports.router import router as reports_router


app = FastAPI(title="Fating API", version="0.1.0")
app.include_router(bazi_router)
app.include_router(profile_router)
app.include_router(matching_router)
app.include_router(conversation_router)
app.include_router(reports_router)


@app.get("/health")
def health() -> dict[str, object]:
    return {"status": "ok", "demo_mode": settings.demo_mode}
