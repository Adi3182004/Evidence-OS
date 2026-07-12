"""
EVIDENCE OS — FastAPI Authentication & Authorization
Uses Supabase Auth JWT token validation.
"""
from typing import Dict, Any
import httpx
from fastapi import Depends, HTTPException, Security, status, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase import Client

from app.core.config import settings
from app.core.supabase_client import get_supabase

security = HTTPBearer(auto_error=False)

import hmac
import hashlib
import time

DEMO_SECRET_KEY = b"evidenceos-demo-secret-key-123-xyz"

def generate_local_demo_token(user_id: str) -> str:
    # Expire in 7 days
    expiry = int(time.time()) + 7 * 24 * 3600
    msg = f"{user_id}:{expiry}"
    sig = hmac.new(DEMO_SECRET_KEY, msg.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"demo:{user_id}:{expiry}:{sig}"

def verify_local_demo_token(token: str) -> Dict[str, Any] | None:
    try:
        if not token or not token.startswith("demo:"):
            return None
        parts = token.split(":")
        if len(parts) != 4:
            return None
        _, user_id, expiry_str, sig = parts
        expiry = int(expiry_str)
        if time.time() < 0 or time.time() > expiry:
            return None # Expired
        
        # Verify signature
        expected_msg = f"{user_id}:{expiry}"
        expected_sig = hmac.new(DEMO_SECRET_KEY, expected_msg.encode("utf-8"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected_sig):
            return None
            
        # Get user details from SQLite local_auth_users table
        from app.core.supabase_client import get_supabase
        db = get_supabase()
        res = db.table("local_auth_users").select("*").eq("id", user_id).execute()
        if not res.data:
            return None
        user = res.data[0]
        return {
            "id": user.get("id"),
            "email": user.get("email"),
            "role": "authenticated"
        }
    except Exception as e:
        print(f"[EVIDENCE OS] Token verification error: {e}")
        return None

# Token prefix or specific token for testing offline
MOCK_TEST_USER = {
    "id": "00000000-0000-0000-0000-000000000000",
    "email": "test-analyst@evidenceos.internal",
    "role": "authenticated",
}


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Security(security),
    request: Request = None
) -> Dict[str, Any]:
    """
    FastAPI dependency to authenticate the Supabase user token or verify the signed HMAC token in local_demo mode.
    """
    if settings.EVIDENCEOS_MODE == "local_demo":
        token = None
        if credentials and credentials.credentials:
            token = credentials.credentials
        elif request:
            auth_header = request.headers.get("Authorization")
            if auth_header and auth_header.lower().startswith("bearer "):
                token = auth_header.split(" ")[1]
        
        if not token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Not authenticated. Missing session credentials.",
            )
        
        user_data = verify_local_demo_token(token)
        if not user_data:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or forged session token.",
            )
        return user_data

    if request:
        auth_header = request.headers.get("Authorization")
        if not auth_header:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Not authenticated",
                headers={"WWW-Authenticate": "Bearer"},
            )

        if not auth_header.lower().startswith("bearer "):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication credentials",
                headers={"WWW-Authenticate": "Bearer"},
            )

    if not credentials or not credentials.credentials or not credentials.credentials.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )

    token = credentials.credentials

    if not settings.SUPABASE_URL:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="SUPABASE_URL is not configured on the server",
        )

    # Perform runtime JWT authentication against the Supabase Auth server
    url = f"{settings.SUPABASE_URL}/auth/v1/user"
    headers = {
        "Authorization": f"Bearer {token}",
        "apikey": settings.SUPABASE_ANON_KEY or settings.SUPABASE_SERVICE_ROLE_KEY or "",
    }

    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            resp = await client.get(url, headers=headers)
            if resp.status_code != 200:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid or expired Supabase credentials",
                )
            user_data = resp.json()
            # Normalise user payload
            return {
                "id": user_data.get("id"),
                "email": user_data.get("email"),
                "role": user_data.get("role", "authenticated"),
            }
        except httpx.RequestError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Authentication server unreachable: {exc}",
            )
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Token verification failed: {exc}",
            )


class CaseAccessVerifier:
    """Dependency validator to verify user permission on case resources."""

    def __init__(self, check_body_case_id: bool = False):
        self.check_body_case_id = check_body_case_id

    async def __call__(
        self,
        case_id: str = None,
        body: Dict[str, Any] = None,
        user: Dict[str, Any] = Depends(get_current_user),
        db: Client = Depends(get_supabase),
    ) -> str:
        """
        Verify case access before execution.
        """
        target_case_id = case_id
        if self.check_body_case_id and body:
            target_case_id = body.get("case_id")

        if not target_case_id:
            return ""

        user_id = user.get("id")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User profile contains no valid ID",
            )

        # 1. Check if case exists and retrieve owner_id
        case_resp = db.table("cases").select("owner_id").eq("id", target_case_id).execute()
        if not case_resp.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Case not found with ID: {target_case_id}",
            )
        
        if case_resp.data[0].get("owner_id") == user_id:
            return target_case_id

        # 2. Check if the user is a member of the case
        member_resp = (
            db.table("case_members")
            .select("user_id")
            .eq("case_id", target_case_id)
            .eq("user_id", user_id)
            .execute()
        )
        if member_resp.data:
            return target_case_id

        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: You do not have permissions to access this case.",
        )


# Direct verifiers
verify_case_path = CaseAccessVerifier(check_body_case_id=False)
verify_case_body = CaseAccessVerifier(check_body_case_id=True)
