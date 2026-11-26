from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.wardrobe import router as wardrobe_router
from app.core.config import get_settings

settings = get_settings()
app = FastAPI(title="Closet Intelligence API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
app.include_router(wardrobe_router, prefix="/api/v1")


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
