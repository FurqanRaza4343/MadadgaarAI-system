from fastapi import APIRouter

from app.config import settings
from app.services.supabase_client import get_supabase

router = APIRouter(tags=["health"])


@router.get("/health")
def health():
    return {"status": "ok", "service": "madadgar-api"}


@router.get("/stats")
def stats():
    try:
        client = get_supabase()
        total = client.select_count("providers")
        by_city = {}
        for city in ("Karachi", "Lahore", "Islamabad"):
            by_city[city] = client.select_count("providers", {"city": city})
        return {
            "providers_total": total,
            "by_city": by_city,
            "supabase_configured": bool(settings.supabase_url and settings.supabase_key),
        }
    except Exception as exc:
        return {"error": str(exc), "supabase_configured": False}
