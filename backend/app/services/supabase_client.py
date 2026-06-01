from functools import lru_cache
from typing import Any

import httpx

from app.config import settings


class SupabaseRest:
    def __init__(self, url: str, key: str):
        self.base = url.rstrip("/") + "/rest/v1"
        self.headers = {
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }

    def rpc(self, fn: str, params: dict[str, Any]) -> list[dict[str, Any]]:
        with httpx.Client(timeout=60.0) as client:
            r = client.post(
                f"{self.base}/rpc/{fn}",
                headers=self.headers,
                json=params,
            )
            r.raise_for_status()
            return r.json()

    def table(self, name: str):
        return _TableClient(self.base, name, self.headers)

    def select_count(self, table: str, filters: dict[str, str] | None = None) -> int:
        headers = {**self.headers, "Prefer": "count=exact"}
        params: dict[str, str] = {"select": "id"}
        if filters:
            for k, v in filters.items():
                params[k] = f"eq.{v}"
        with httpx.Client(timeout=30.0) as client:
            r = client.get(f"{self.base}/{table}", headers=headers, params=params)
            r.raise_for_status()
            content_range = r.headers.get("content-range", "")
            if "/" in content_range:
                return int(content_range.split("/")[-1])
            return len(r.json())


class _TableClient:
    def __init__(self, base: str, table: str, headers: dict[str, str]):
        self.url = f"{base}/{table}"
        self.headers = headers

    def insert(self, rows: list[dict[str, Any]] | dict[str, Any]):
        payload = rows if isinstance(rows, list) else [rows]
        return _InsertOp(self.url, self.headers, payload)


class _InsertOp:
    def __init__(self, url: str, headers: dict[str, str], payload: list[dict]):
        self.url = url
        self.headers = headers
        self.payload = payload

    def select(self):
        return self

    def execute(self):
        with httpx.Client(timeout=60.0) as client:
            r = client.post(self.url, headers=self.headers, json=self.payload)
            r.raise_for_status()
            return type("R", (), {"data": r.json()})()


@lru_cache
def get_supabase() -> SupabaseRest:
    if not settings.supabase_url or not settings.supabase_key:
        raise RuntimeError("Set SUPABASE_URL and SUPABASE_KEY in .env")
    return SupabaseRest(settings.supabase_url, settings.supabase_key)
