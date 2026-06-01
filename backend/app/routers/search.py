from fastapi import APIRouter, HTTPException, Query

from app.models.schemas import ProviderOut, SearchRequest
from app.services.providers import search_providers, slug_from_category_name

router = APIRouter(prefix="/search", tags=["search"])


@router.post("/providers", response_model=list[ProviderOut])
def search_providers_post(body: SearchRequest):
    slug = body.category_slug or (slug_from_category_name(body.category) if body.category else None)
    try:
        return search_providers(
            city=body.city,
            category_slug=slug,
            lat=body.lat,
            lng=body.lng,
            limit=body.limit,
            min_rating=body.min_rating,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/providers", response_model=list[ProviderOut])
def search_providers_get(
    city: str | None = Query(None),
    category: str | None = Query(None),
    category_slug: str | None = Query(None),
    lat: float | None = Query(None),
    lng: float | None = Query(None),
    limit: int = Query(20, ge=1, le=50),
    min_rating: float = Query(0, ge=0, le=5),
):
    slug = category_slug or (slug_from_category_name(category) if category else None)
    try:
        return search_providers(
            city=city,
            category_slug=slug,
            lat=lat,
            lng=lng,
            limit=limit,
            min_rating=min_rating,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
