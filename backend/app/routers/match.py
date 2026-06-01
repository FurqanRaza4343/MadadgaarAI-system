import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

from app.models.schemas import MatchRequest, MatchResponse, ProviderOut
from app.services.matcher import (
    build_explanation_ur,
    parse_intent_local,
    parse_intent_with_gemini,
)
from app.services.providers import search_providers, slug_from_category_name
from app.services.supabase_client import get_supabase

router = APIRouter(prefix="/match", tags=["ai-match"])


@router.post("", response_model=MatchResponse)
async def ai_match(body: MatchRequest):
    intent = await parse_intent_with_gemini(body.query, body.city)
    if not intent:
        intent = parse_intent_local(body.query, body.city)

    slug = intent.get("service_slug") or "general"
    if slug and "-" not in slug and slug != "general":
        slug = slug_from_category_name(slug)

    try:
        providers = search_providers(
            city=body.city,
            category_slug=slug,
            lat=body.lat,
            lng=body.lng,
            limit=body.limit,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    best = providers[0] if providers else None
    explanation = build_explanation_ur(best, intent, len(providers))

    try:
        client = get_supabase()
        client.table("search_logs").insert(
            {
                "query_text": body.query,
                "city": body.city,
                "category_slug": slug,
                "user_lat": body.lat,
                "user_lng": body.lng,
                "results_count": len(providers),
                "metadata": {"intent": intent},
            }
        ).execute()
    except Exception:
        pass

    return MatchResponse(
        intent=intent,
        providers=[ProviderOut(**p) for p in providers],
        best_match=ProviderOut(**best) if best else None,
        explanation_ur=explanation,
    )
