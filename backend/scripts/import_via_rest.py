#!/usr/bin/env python3
"""Import providers via Supabase REST API (httpx only)."""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

import httpx
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))
load_dotenv(ROOT / ".env")

from app.services.normalizer import load_all_json  # noqa: E402


def main() -> None:
    url = (os.getenv("SUPABASE_URL") or os.getenv("VITE_SUPABASE_URL", "")).rstrip("/")
    key = (
        os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        or os.getenv("SUPABASE_KEY")
        or os.getenv("VITE_SUPABASE_ANON_KEY", "")
    )
    if not url or not key:
        print("Missing SUPABASE_URL or SUPABASE_KEY")
        sys.exit(1)

    providers = load_all_json(ROOT / "data" / "scraped")
    headers = {
        "apikey": key,
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates,return=minimal",
    }
    endpoint = f"{url}/rest/v1/providers"
    batch_size = 50
    ok = 0

    with httpx.Client(timeout=120.0) as client:
        for i in range(0, len(providers), batch_size):
            batch = providers[i : i + batch_size]
            payload = []
            for row in batch:
                payload.append(
                    {
                        "google_place_id": row.get("google_place_id"),
                        "name": row["name"],
                        "category_slug": row["category_slug"],
                        "category_raw": row["category_raw"],
                        "city": row["city"],
                        "address": row["address"],
                        "rating": row["rating"],
                        "review_count": row["review_count"],
                        "website": row["website"],
                        "phone": row["phone"],
                        "lat": row["lat"],
                        "lng": row["lng"],
                        "status": row["status"],
                        "completed_jobs": row["completed_jobs"],
                        "price_range": row["price_range"],
                        "source_file": row["source_file"],
                        "metadata": row["metadata"],
                    }
                )
            params = {"on_conflict": "google_place_id"}
            r = client.post(endpoint, headers=headers, params=params, json=payload)
            if r.status_code >= 400:
                print(f"Batch {i//batch_size} failed: {r.status_code} {r.text[:500]}")
            else:
                ok += len(batch)
                print(f"Imported {ok}/{len(providers)}")

    print(f"Finished: {ok} rows")


if __name__ == "__main__":
    main()
