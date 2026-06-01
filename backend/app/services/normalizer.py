"""Normalize Apify / Google Places JSON into provider records."""
from __future__ import annotations

import hashlib
import re
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse

CITY_CENTROIDS: dict[str, tuple[float, float]] = {
    "Karachi": (24.8607, 67.0011),
    "Lahore": (31.5204, 74.3587),
    "Islamabad": (33.6844, 73.0479),
}

CATEGORY_RULES: list[tuple[str, str]] = [
    ("air conditioning", "ac-technician"),
    ("ac repair", "ac-technician"),
    ("hvac", "ac-technician"),
    ("cooling", "ac-technician"),
    ("fridge", "ac-technician"),
    ("plumb", "plumber"),
    ("pipe", "plumber"),
    ("water", "plumber"),
    ("electric", "electrician"),
    ("wiring", "electrician"),
    ("salon", "beautician"),
    ("beauty", "beautician"),
    ("barber", "beautician"),
    ("hair", "beautician"),
    ("makeup", "beautician"),
    ("clean", "cleaner"),
    ("housekeep", "cleaner"),
    ("tutor", "tutor"),
    ("tuition", "tutor"),
    ("teacher", "tutor"),
    ("coaching", "tutor"),
    ("mechanic", "mechanic"),
    ("auto repair", "mechanic"),
    ("car repair", "mechanic"),
    ("garage", "mechanic"),
]


def extract_place_id(url: str | None) -> str | None:
    if not url:
        return None
    parsed = urlparse(url)
    qs = parse_qs(parsed.query)
    place_ids = qs.get("query_place_id") or qs.get("place_id")
    if place_ids:
        return place_ids[0]
    match = re.search(r"place_id[=:]([A-Za-z0-9_-]+)", url)
    return match.group(1) if match else None


def normalize_phone(phone: str | None) -> str | None:
    if not phone:
        return None
    cleaned = re.sub(r"[^\d+]", "", phone.strip())
    return cleaned or None


def map_category(raw: str | None, categories: list[str] | None = None) -> tuple[str, str]:
    parts: list[str] = []
    if raw:
        parts.append(raw.lower())
    for c in categories or []:
        parts.append(c.lower())
    blob = " ".join(parts)
    for needle, slug in CATEGORY_RULES:
        if needle in blob:
            return slug, raw or (categories[0] if categories else "General Service")
    return "general", raw or (categories[0] if categories else "General Service")


def infer_city_from_path(path: Path) -> str | None:
    parts = [p.lower() for p in path.parts]
    if any("karachi" in p for p in parts):
        return "Karachi"
    if any("lahore" in p for p in parts):
        return "Lahore"
    if any("islamabad" in p for p in parts):
        return "Islamabad"
    return None


def normalize_city(name: str | None, path: Path) -> str:
    if name:
        n = name.strip().title()
        if n in CITY_CENTROIDS:
            return n
    inferred = infer_city_from_path(path)
    return inferred or "Karachi"


def build_address(street: str | None, city: str) -> str | None:
    if street and street.strip():
        s = street.strip()
        if city.lower() not in s.lower():
            return f"{s}, {city}"
        return s
    return city


def approx_coords(city: str, seed: str) -> tuple[float, float]:
    base_lat, base_lng = CITY_CENTROIDS.get(city, CITY_CENTROIDS["Karachi"])
    h = int(hashlib.md5(seed.encode()).hexdigest()[:8], 16)
    lat_offset = ((h % 1000) - 500) / 50000.0
    lng_offset = (((h // 1000) % 1000) - 500) / 50000.0
    return round(base_lat + lat_offset, 6), round(base_lng + lng_offset, 6)


def normalize_record(item: dict[str, Any], source_file: str) -> dict[str, Any] | None:
    name = (item.get("title") or item.get("name") or "").strip()
    if not name or len(name) < 2:
        return None

    path = Path(source_file)
    city = normalize_city(item.get("city"), path)
    category_slug, category_raw = map_category(
        item.get("categoryName"),
        item.get("categories") if isinstance(item.get("categories"), list) else None,
    )
    place_id = extract_place_id(item.get("url"))
    phone = normalize_phone(item.get("phone"))
    dedup_key = place_id or f"{name}|{phone}|{city}".lower()

    rating = item.get("totalScore")
    if rating is not None:
        try:
            rating = max(0.0, min(5.0, float(rating)))
        except (TypeError, ValueError):
            rating = None

    reviews = item.get("reviewsCount") or 0
    try:
        reviews = max(0, int(reviews))
    except (TypeError, ValueError):
        reviews = 0

    lat, lng = approx_coords(city, dedup_key)
    address = build_address(item.get("street"), city)
    website = (item.get("website") or "").strip() or None

    return {
        "google_place_id": place_id,
        "name": name[:500],
        "category_slug": category_slug,
        "category_raw": (category_raw or "")[:255],
        "city": city,
        "address": address,
        "rating": rating,
        "review_count": reviews,
        "website": website,
        "phone": phone,
        "lat": lat,
        "lng": lng,
        "status": "available",
        "completed_jobs": min(200, max(5, reviews * 2 + 10)),
        "price_range": "Rs. 1,000–3,000",
        "source_file": source_file,
        "metadata": {
            "dedup_key": dedup_key,
            "google_url": item.get("url"),
            "country_code": item.get("countryCode"),
        },
    }


def load_all_json(data_dir: str | Path) -> list[dict[str, Any]]:
    root = Path(data_dir)
    if not root.exists():
        raise FileNotFoundError(f"Data directory not found: {root}")

    seen: set[str] = set()
    providers: list[dict[str, Any]] = []

    for json_path in sorted(root.rglob("*.json")):
        import json

        with json_path.open(encoding="utf-8") as f:
            data = json.load(f)
        if not isinstance(data, list):
            continue

        for item in data:
            if not isinstance(item, dict):
                continue
            row = normalize_record(item, str(json_path.relative_to(root)))
            if not row:
                continue
            key = row["metadata"]["dedup_key"]
            if key in seen:
                continue
            seen.add(key)
            providers.append(row)

    return providers
