"""
Supabase client dependency — uses service role key for server-side access.
The service role key bypasses RLS; ensure endpoints validate identity appropriately.
"""
from functools import lru_cache
from fastapi import Request
from supabase import create_client, Client
from app.core.config import settings


@lru_cache(maxsize=1)
def get_supabase() -> Client:
    """Return a cached Supabase client (using service role key)."""
    if settings.EVIDENCEOS_MODE == "local_demo":
        from app.core.sqlite_supabase_client import SQLiteSupabaseClient
        return SQLiteSupabaseClient()

    key = settings.SUPABASE_SERVICE_ROLE_KEY
    if not settings.SUPABASE_URL or not key:
        raise RuntimeError(
            "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env when running in Supabase mode."
        )
    return create_client(settings.SUPABASE_URL, key)


def get_user_supabase(request: Request) -> Client:
    """Return a Supabase client scoped to the current user's JWT authorization header, or SQLite client in local demo mode."""
    if settings.EVIDENCEOS_MODE == "local_demo":
        from app.core.sqlite_supabase_client import SQLiteSupabaseClient
        return SQLiteSupabaseClient()

    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.lower().startswith("bearer "):
        token = auth_header.split(" ")[1]
        client = create_client(settings.SUPABASE_URL, settings.SUPABASE_ANON_KEY)
        client.postgrest.auth(token)
        return client
    return get_supabase()
