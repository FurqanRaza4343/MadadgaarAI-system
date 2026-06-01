#!/usr/bin/env python3
"""Generate SQL batch files for Supabase import (stdlib only)."""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from app.services.normalizer import load_all_json  # noqa: E402


def esc(val) -> str:
    if val is None:
        return "NULL"
    if isinstance(val, bool):
        return "TRUE" if val else "FALSE"
    if isinstance(val, (int, float)):
        return str(val)
    if isinstance(val, dict):
        return "'" + json.dumps(val, ensure_ascii=False).replace("'", "''") + "'::jsonb"
    s = str(val).replace("'", "''")
    return f"'{s}'"


def main() -> None:
    providers = load_all_json(ROOT / "data" / "scraped")
    out_dir = ROOT / "backend" / "sql_batches"
    out_dir.mkdir(exist_ok=True)

    batch_size = 40
    for i in range(0, len(providers), batch_size):
        batch = providers[i : i + batch_size]
        values = []
        for row in batch:
            cols = [
                esc(row.get("google_place_id")),
                esc(row["name"]),
                esc(row["category_slug"]),
                esc(row["category_raw"]),
                esc(row["city"]),
                esc(row["address"]),
                esc(row["rating"]),
                str(row["review_count"]),
                esc(row.get("website")),
                esc(row.get("phone")),
                str(row["lat"]),
                str(row["lng"]),
                esc(row["status"]),
                str(row["completed_jobs"]),
                esc(row["price_range"]),
                esc(row["source_file"]),
                esc(row["metadata"]),
            ]
            values.append(f"({', '.join(cols)})")

        sql = (
            "INSERT INTO providers (google_place_id, name, category_slug, category_raw, "
            "city, address, rating, review_count, website, phone, lat, lng, status, "
            "completed_jobs, price_range, source_file, metadata) VALUES\n"
            + ",\n".join(values)
            + "\nON CONFLICT (google_place_id) DO UPDATE SET\n"
            "  name = EXCLUDED.name,\n"
            "  rating = EXCLUDED.rating,\n"
            "  review_count = EXCLUDED.review_count,\n"
            "  updated_at = NOW();\n"
        )
        path = out_dir / f"batch_{i // batch_size:03d}.sql"
        path.write_text(sql, encoding="utf-8")

    print(f"Generated {len(list(out_dir.glob('batch_*.sql')))} batches, {len(providers)} providers")


if __name__ == "__main__":
    main()
