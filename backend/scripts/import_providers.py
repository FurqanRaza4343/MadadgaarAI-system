#!/usr/bin/env python3
"""
Import all scraped Google Places JSON files into Supabase providers table.

Usage (from project root):
  pip install -r backend/requirements.txt
  python backend/scripts/import_providers.py

Requires in .env:
  SUPABASE_URL=https://vjoprhriwiukszwkihmu.supabase.co
  SUPABASE_SERVICE_ROLE_KEY=...   (Dashboard → Settings → API → service_role)
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

# Allow imports from backend/app
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from dotenv import load_dotenv

load_dotenv(ROOT / ".env")

from app.services.normalizer import load_all_json  # noqa: E402


def main() -> None:
    data_dir = os.getenv("DATA_DIR", str(ROOT / "data" / "scraped"))
    url = os.getenv("SUPABASE_URL") or os.getenv("VITE_SUPABASE_URL") or os.getenv(
        "NEXT_PUBLIC_SUPABASE_URL"
    )
    key = (
        os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        or os.getenv("SUPABASE_KEY")
        or os.getenv("VITE_SUPABASE_ANON_KEY")
        or os.getenv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY")
    )

    if not url or not key:
        print("ERROR: Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env")
        sys.exit(1)

    providers = load_all_json(data_dir)
    print(f"Normalized {len(providers)} unique providers from {data_dir}")

    out_path = ROOT / "backend" / "import_payload.json"
    with out_path.open("w", encoding="utf-8") as f:
        json.dump(providers, f, ensure_ascii=False)
    print(f"Wrote {out_path}")

    from supabase import create_client

    client = create_client(url, key)
    batch_size = 100
    inserted = 0
    errors = 0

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
        try:
            client.table("providers").upsert(
                payload,
                on_conflict="google_place_id",
            ).execute()
            inserted += len(batch)
            print(f"  Upserted {inserted}/{len(providers)}")
        except Exception as exc:
            errors += len(batch)
            print(f"  Batch failed: {exc}")

    print(f"Done. Inserted/updated ~{inserted}, errors ~{errors}")


if __name__ == "__main__":
    main()
