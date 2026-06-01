from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import bookings, health, match, search

app = FastAPI(
    title="Madadgar AI API",
    description="Local services marketplace — search, AI match, bookings",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(search.router, prefix="/api/v1")
app.include_router(match.router, prefix="/api/v1")
app.include_router(bookings.router, prefix="/api/v1")
