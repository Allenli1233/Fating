from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import engine
from app.models.base import Base
from app.modules.auth.router import router as auth_router
from app.modules.bazi.router import router as bazi_router
from app.modules.profile.router import router as profile_router
from app.modules.matching.router import router as matching_router
from app.modules.conversation.router import router as conversation_router
from app.modules.reports.router import router as reports_router
from app.modules.demo.router import router as demo_router
from app.modules.points.router import router as points_router
from app.modules.social.router import router as social_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="Fating API", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router)
app.include_router(bazi_router)
app.include_router(profile_router)
app.include_router(matching_router)
app.include_router(conversation_router)
app.include_router(reports_router)
app.include_router(demo_router)
app.include_router(points_router)
app.include_router(social_router)


@app.get("/health")
def health() -> dict[str, object]:
    return {"status": "ok", "demo_mode": settings.demo_mode}
