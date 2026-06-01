from __future__ import annotations

from typing import Any

from app.services.supabase_client import get_supabase


def _format_distance(km: float | None) -> str | None:
    if km is None:
        return None
    return f"{km:.1f}km"


def row_to_provider(row: dict[str, Any]) -> dict[str, Any]:
    dist_km = row.get("distance_km") or row.get("dist_km")
    return {
        "id": str(row.get("id", "")),
        "name": row.get("name", ""),
        "category": row.get("category_display") or row.get("category", ""),
        "category_slug": row.get("category_slug", "general"),
        "city": row.get("city", ""),
        "address": row.get("address"),
        "location": (row.get("address") or "").split(",")[0] if row.get("address") else row.get("city"),
        "rating": float(row["rating"]) if row.get("rating") is not None else None,
        "review_count": int(row.get("review_count") or 0),
        "website": row.get("website"),
        "phone": row.get("phone"),
        "lat": row.get("lat"),
        "lng": row.get("lng"),
        "distance_km": dist_km,
        "distance": _format_distance(dist_km) if dist_km is not None else "N/A",
        "rank_score": row.get("rank_score"),
        "status": "Available" if row.get("status", "available") == "available" else "Busy",
        "completed_jobs": int(row.get("completed_jobs") or row.get("review_count") or 0),
        "price_range": row.get("price_range") or "Rs. 1,000–3,000",
    }


def search_providers(
    city: str | None = None,
    category_slug: str | None = None,
    lat: float | None = None,
    lng: float | None = None,
    limit: int = 20,
    min_rating: float = 0,
) -> list[dict[str, Any]]:
    client = get_supabase()
    params: dict[str, Any] = {
        "p_limit": limit,
        "p_min_rating": min_rating,
    }
    if city:
        params["p_city"] = city
    if category_slug:
        params["p_category_slug"] = category_slug
    if lat is not None and lng is not None:
        params["p_lat"] = lat
        params["p_lng"] = lng

    rows = client.rpc("search_providers", params)
    return [row_to_provider(r) for r in rows]


def slug_from_category_name(name: str) -> str:
    mapping = {
        "plumber": "plumber",
        "ac technician": "ac-technician",
        "electrician": "electrician",
        "beautician": "beautician",
        "cleaner": "cleaner",
        "tutor": "tutor",
        "mechanic": "mechanic",
    }
    return mapping.get(name.lower().strip(), name.lower().replace(" ", "-"))
