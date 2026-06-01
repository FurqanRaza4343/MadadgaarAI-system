#!/usr/bin/env python3
"""Apply schema + import providers to Supabase (needs DB password or service role)."""
from __future__ import annotations

import os
import sys
from pathlib import Path

import httpx
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")

MIGRATION = ROOT / "supabase" / "migrations" / "001_madadgar_full_schema.sql"


def apply_schema_psycopg(database_url: str) -> bool:
    try:
        import psycopg2
    except ImportError:
        print("Install: pip install psycopg2-binary")
        return False

    sql = MIGRATION.read_text(encoding="utf-8")
    conn = psycopg2.connect(database_url)
    conn.autocommit = True
    try:
        with conn.cursor() as cur:
            cur.execute(sql)
        print("Schema applied via PostgreSQL.")
        return True
    finally:
        conn.close()


def apply_schema_supabase_http(project_ref: str, access_token: str) -> bool:
    """Supabase Management API — requires personal access token."""
    sql = MIGRATION.read_text(encoding="utf-8")
    url = f"https://api.supabase.com/v1/projects/{project_ref}/database/query"
    r = httpx.post(
        url,
        headers={"Authorization": f"Bearer {access_token}", "Content-Type": "application/json"},
        json={"query": sql},
        timeout=120.0,
    )
    if r.status_code >= 400:
        print(f"Management API failed: {r.status_code} {r.text[:400]}")
        return False
    print("Schema applied via Supabase Management API.")
    return True


def tables_exist(url: str, key: str) -> bool:
    headers = {"apikey": key, "Authorization": f"Bearer {key}"}
    r = httpx.get(f"{url.rstrip('/')}/rest/v1/providers?select=id&limit=1", headers=headers, timeout=30.0)
    if r.status_code == 200:
        return True
    if r.status_code == 404 or "PGRST205" in r.text:
        return False
    print(f"providers check: {r.status_code} {r.text[:200]}")
    return r.status_code == 200


def main() -> None:
    url = (os.getenv("SUPABASE_URL") or os.getenv("VITE_SUPABASE_URL", "")).rstrip("/")
    key = (
        os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        or os.getenv("SUPABASE_KEY")
        or os.getenv("VITE_SUPABASE_ANON_KEY", "")
    )
    if not url or not key:
        print("Set SUPABASE_URL and SUPABASE_KEY in .env")
        sys.exit(1)

    if tables_exist(url, key):
        print("Tables already exist — skipping schema.")
    else:
        db_url = os.getenv("DATABASE_URL") or os.getenv("SUPABASE_DB_URL")
        if db_url:
            if not apply_schema_psycopg(db_url):
                sys.exit(1)
        else:
            token = os.getenv("SUPABASE_ACCESS_TOKEN")
            ref = url.split("//")[1].split(".")[0] if "//" in url else ""
            if token and ref:
                if not apply_schema_supabase_http(ref, token):
                    sys.exit(1)
            else:
                print(
                    "\n⚠️  Tables missing. Add ONE of these to .env then re-run:\n"
                    "  DATABASE_URL=postgresql://postgres:YOUR_DB_PASSWORD@db.XXX.supabase.co:5432/postgres\n"
                    "  (Supabase → Project Settings → Database → Connection string)\n"
                    "OR paste supabase/migrations/001_madadgar_full_schema.sql in Supabase SQL Editor.\n"
                )
                sys.exit(1)

    # Import data
    import subprocess

    r = subprocess.run([sys.executable, str(ROOT / "backend" / "scripts" / "import_via_rest.py")], cwd=ROOT)
    sys.exit(r.returncode)


if __name__ == "__main__":
    main()
