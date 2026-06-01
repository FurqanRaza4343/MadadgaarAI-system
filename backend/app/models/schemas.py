from typing import Any, Literal

from pydantic import BaseModel, Field


class ProviderOut(BaseModel):
    id: str
    name: str
    category: str
    category_slug: str
    city: str
    address: str | None = None
    location: str | None = None
    rating: float | None = None
    review_count: int = 0
    website: str | None = None
    phone: str | None = None
    lat: float | None = None
    lng: float | None = None
    distance_km: float | None = None
    distance: str | None = None
    rank_score: float | None = None
    status: str = "Available"
    completed_jobs: int = 0
    price_range: str | None = None


class SearchRequest(BaseModel):
    city: str | None = None
    category: str | None = None
    category_slug: str | None = None
    lat: float | None = None
    lng: float | None = None
    limit: int = Field(default=20, ge=1, le=50)
    min_rating: float = Field(default=0, ge=0, le=5)


class MatchRequest(BaseModel):
    query: str
    city: str
    lat: float | None = None
    lng: float | None = None
    limit: int = Field(default=10, ge=1, le=20)


class MatchResponse(BaseModel):
    intent: dict[str, Any]
    providers: list[ProviderOut]
    best_match: ProviderOut | None = None
    explanation_ur: str


class BookingCreate(BaseModel):
    provider_id: str
    provider_name: str
    service: str
    city: str
    location: str
    scheduled_time: str = "ASAP"
    urgency: Literal["Critical", "Standard", "Low"] = "Standard"
    user_lat: float | None = None
    user_lng: float | None = None
    price: float | None = None


class BookingOut(BaseModel):
    booking_id: str
    status: str
    provider_name: str
    estimated_arrival: str | None = None
    follow_up_steps: list[str] = []
