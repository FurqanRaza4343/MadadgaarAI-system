"""AI-assisted provider matching from natural language (Roman Urdu / English)."""
from __future__ import annotations

import json
import re
from typing import Any

from app.config import settings

CATEGORY_ALIASES: dict[str, str] = {
    "plumber": "plumber",
    "nal": "plumber",
    "nalkay": "plumber",
    "pipe": "plumber",
    "ac": "ac-technician",
    "cooling": "ac-technician",
    "air condition": "ac-technician",
    "electric": "electrician",
    "bijli": "electrician",
    "wiring": "electrician",
    "salon": "beautician",
    "beauty": "beautician",
    "barber": "beautician",
    "hair": "beautician",
    "safai": "cleaner",
    "clean": "cleaner",
    "tutor": "tutor",
    "teacher": "tutor",
    "tuition": "tutor",
    "mechanic": "mechanic",
    "garage": "mechanic",
}


def parse_intent_local(query: str, city: str) -> dict[str, Any]:
    q = query.lower()
    category_slug = "general"
    for key, slug in CATEGORY_ALIASES.items():
        if key in q:
            category_slug = slug
            break

    area = city
    area_patterns = [
        r"\b(g-\d+|f-\d+|i-\d+|e-\d+)\b",
        r"\b(dha|clifton|gulberg|bahria|blue area|saddar)\b",
    ]
    for pat in area_patterns:
        m = re.search(pat, q, re.I)
        if m:
            area = m.group(1).upper() if "-" in m.group(1) else m.group(1).title()
            break

    urgency = "Critical" if any(w in q for w in ["urgent", "jaldi", "emergency", "foran"]) else "Standard"
    return {
        "service_slug": category_slug,
        "location": area,
        "time": "ASAP",
        "urgency": urgency,
        "city": city,
    }


async def parse_intent_with_gemini(query: str, city: str) -> dict[str, Any] | None:
    if not settings.gemini_api_key:
        return None
    try:
        import google.generativeai as genai

        genai.configure(api_key=settings.gemini_api_key)
        model = genai.GenerativeModel("gemini-2.0-flash")
        prompt = f"""Parse this Madadgar AI user request for city {city}.
Return ONLY JSON with keys: service_slug (plumber|ac-technician|electrician|beautician|cleaner|tutor|mechanic|general), location (area), time, urgency (Critical|Standard|Low).
User: {query}"""
        resp = model.generate_content(prompt)
        text = (resp.text or "{}").replace("```json", "").replace("```", "").strip()
        data = json.loads(text)
        data["city"] = city
        return data
    except Exception:
        return None


def build_explanation_ur(
    best: dict[str, Any] | None,
    intent: dict[str, Any],
    providers_count: int,
) -> str:
    if not providers_count:
        return (
            f"Maaf kijiye, {intent.get('city', 'aap ke shehar')} mein "
            f"{intent.get('service_slug', 'ye service')} ke liye abhi provider nahi mila."
        )
    if not best:
        return f"{providers_count} providers milay hain. Neeche list dekhein."

    dist = best.get("distance_km")
    dist_txt = f"{dist:.1f} km door" if dist is not None else "doori calculate nahi hui"
    rating = best.get("rating") or 0
    reviews = best.get("review_count") or 0
    return (
        f"Aap ke liye best match: **{best.get('name')}** ({best.get('category', '')}). "
        f"Rating {rating}/5 ({reviews} reviews). {dist_txt}. "
        f"Location: {best.get('address') or best.get('location')}. "
        f"Phone: {best.get('phone') or 'available on booking'}."
    )
