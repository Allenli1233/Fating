from fastapi import FastAPI

from app.core.config import settings
from app.modules.bazi.router import router as bazi_router


app = FastAPI(title="Fating API", version="0.1.0")
app.include_router(bazi_router)


@app.get("/health")
def health() -> dict[str, object]:
    return {"status": "ok", "demo_mode": settings.demo_mode}
