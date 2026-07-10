"""
Tests for EVIDENCE OS Auth and Video processing service.
Run with: pytest tests/ -v
"""
import os
import tempfile
from unittest.mock import patch, MagicMock
import pytest
from fastapi import HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
import numpy as np
import cv2

from app.core.auth import get_current_user, CaseAccessVerifier, verify_case_path, verify_case_body
from app.services.video.video_service import VideoProcessor
from app.core.config import settings

# ─── Auth Verification Tests (Red Flag 3 & 4) ───────────────────

@pytest.mark.asyncio
async def test_jwt_missing_url_configuration():
    """Verify that 500 error is raised if SUPABASE_URL is missing."""
    original_url = settings.SUPABASE_URL
    settings.SUPABASE_URL = ""
    try:
        credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials="some.token")
        with pytest.raises(HTTPException) as exc_info:
            await get_current_user(credentials)
        assert exc_info.value.status_code == status.HTTP_500_INTERNAL_SERVER_ERROR
        assert "SUPABASE_URL is not configured" in exc_info.value.detail
    finally:
        settings.SUPABASE_URL = original_url


@pytest.mark.asyncio
async def test_jwt_verification_success():
    """Verify that a valid token parses and returns the user object."""
    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = {
        "id": "user-123",
        "email": "analyst@evidenceos.internal",
        "role": "authenticated"
    }

    original_url = settings.SUPABASE_URL
    if not settings.SUPABASE_URL:
        settings.SUPABASE_URL = "https://mock-supabase.co"

    try:
        with patch("httpx.AsyncClient.get", return_value=mock_resp) as mock_get:
            credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials="valid.jwt.token")
            user = await get_current_user(credentials)
            
            assert user["id"] == "user-123"
            assert user["email"] == "analyst@evidenceos.internal"
            
            # Verify the headers are passed correctly
            mock_get.assert_called_once()
            args, kwargs = mock_get.call_args
            headers = kwargs.get("headers", {})
            assert headers.get("Authorization") == "Bearer valid.jwt.token"
            assert "apikey" in headers
    finally:
        settings.SUPABASE_URL = original_url


@pytest.mark.asyncio
async def test_jwt_verification_invalid_token():
    """Verify that an invalid token returns 401 Unauthorized."""
    mock_resp = MagicMock()
    mock_resp.status_code = 401

    original_url = settings.SUPABASE_URL
    if not settings.SUPABASE_URL:
        settings.SUPABASE_URL = "https://mock-supabase.co"

    try:
        with patch("httpx.AsyncClient.get", return_value=mock_resp):
            credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials="invalid.jwt.token")
            with pytest.raises(HTTPException) as exc_info:
                await get_current_user(credentials)
            assert exc_info.value.status_code == status.HTTP_401_UNAUTHORIZED
            assert "Invalid or expired Supabase credentials" in exc_info.value.detail
    finally:
        settings.SUPABASE_URL = original_url


@pytest.mark.asyncio
async def test_jwt_verification_provider_unavailable():
    """Verify that an unreachable auth server returns 503 Service Unavailable."""
    import httpx

    original_url = settings.SUPABASE_URL
    if not settings.SUPABASE_URL:
        settings.SUPABASE_URL = "https://mock-supabase.co"

    try:
        # Mock side_effect to raise httpx.RequestError
        with patch("httpx.AsyncClient.get", side_effect=httpx.RequestError("Connection timeout")):
            credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials="timeout.token")
            with pytest.raises(HTTPException) as exc_info:
                await get_current_user(credentials)
            assert exc_info.value.status_code == status.HTTP_503_SERVICE_UNAVAILABLE
            assert "Authentication server unreachable" in exc_info.value.detail
    finally:
        settings.SUPABASE_URL = original_url


@pytest.mark.asyncio
async def test_jwt_verification_unexpected_error():
    """Verify that unexpected exceptions during request raise 401 verification failed."""
    original_url = settings.SUPABASE_URL
    if not settings.SUPABASE_URL:
        settings.SUPABASE_URL = "https://mock-supabase.co"

    try:
        with patch("httpx.AsyncClient.get", side_effect=ValueError("Parsing error")):
            credentials = HTTPAuthorizationCredentials(scheme="Bearer", credentials="error.token")
            with pytest.raises(HTTPException) as exc_info:
                await get_current_user(credentials)
            assert exc_info.value.status_code == status.HTTP_401_UNAUTHORIZED
            assert "Token verification failed" in exc_info.value.detail
    finally:
        settings.SUPABASE_URL = original_url


# ─── Case Access Authorization Tests ─────────────────────────────

@pytest.mark.asyncio
async def test_case_authorization_owner():
    """Verify that a case owner is successfully authorized."""
    mock_user = {"id": "user-123", "email": "owner@evidenceos.internal"}
    
    # Mock database responses for chain
    mock_db = MagicMock()
    mock_db.table.return_value = mock_db
    mock_db.select.return_value = mock_db
    mock_db.eq.return_value = mock_db
    # Mock data return value for owner check
    mock_db.execute.return_value = MagicMock(data=[{"owner_id": "user-123"}])

    verifier = CaseAccessVerifier(check_body_case_id=False)
    result = await verifier(case_id="case-111", user=mock_user, db=mock_db)
    
    assert result == "case-111"
    mock_db.table.assert_called_once_with("cases")


@pytest.mark.asyncio
async def test_case_authorization_member():
    """Verify that a case member who is not the owner is successfully authorized."""
    mock_user = {"id": "user-456", "email": "member@evidenceos.internal"}
    
    # Mock database calls
    mock_db = MagicMock()
    mock_db.table.return_value = mock_db
    mock_db.select.return_value = mock_db
    mock_db.eq.return_value = mock_db
    
    # Sequence of return values: 
    # 1. owner check returns owner_id = "user-123" (does not match user-456)
    # 2. member check returns user_id = "user-456" (found membership)
    owner_mock_execute = MagicMock(data=[{"owner_id": "user-123"}])
    member_mock_execute = MagicMock(data=[{"user_id": "user-456"}])
    mock_db.execute.side_effect = [owner_mock_execute, member_mock_execute]

    verifier = CaseAccessVerifier(check_body_case_id=False)
    result = await verifier(case_id="case-111", user=mock_user, db=mock_db)
    
    assert result == "case-111"
    assert mock_db.table.call_count == 2
    mock_db.table.assert_any_call("cases")
    mock_db.table.assert_any_call("case_members")


@pytest.mark.asyncio
async def test_case_authorization_forbidden():
    """Verify that a user who is neither owner nor member is rejected with 403 Forbidden."""
    mock_user = {"id": "user-999", "email": "stranger@evidenceos.internal"}
    
    mock_db = MagicMock()
    mock_db.table.return_value = mock_db
    mock_db.select.return_value = mock_db
    mock_db.eq.return_value = mock_db
    
    # 1. owner check returns owner_id = "user-123"
    # 2. member check returns empty array
    owner_mock_execute = MagicMock(data=[{"owner_id": "user-123"}])
    member_mock_execute = MagicMock(data=[])
    mock_db.execute.side_effect = [owner_mock_execute, member_mock_execute]

    verifier = CaseAccessVerifier(check_body_case_id=False)
    with pytest.raises(HTTPException) as exc_info:
        await verifier(case_id="case-111", user=mock_user, db=mock_db)
    
    assert exc_info.value.status_code == status.HTTP_403_FORBIDDEN
    assert "Forbidden" in exc_info.value.detail


@pytest.mark.asyncio
async def test_case_authorization_nonexistent_case():
    """Verify that checking a nonexistent case returns 404 Not Found."""
    mock_user = {"id": "user-123", "email": "owner@evidenceos.internal"}
    
    mock_db = MagicMock()
    mock_db.table.return_value = mock_db
    mock_db.select.return_value = mock_db
    mock_db.eq.return_value = mock_db
    # Cases query returns empty list
    mock_db.execute.return_value = MagicMock(data=[])

    verifier = CaseAccessVerifier(check_body_case_id=False)
    with pytest.raises(HTTPException) as exc_info:
        await verifier(case_id="case-nonexistent", user=mock_user, db=mock_db)
    
    assert exc_info.value.status_code == status.HTTP_404_NOT_FOUND
    assert "Case not found" in exc_info.value.detail


# ─── Video Processor Tests ────────────────────────────────────

@pytest.fixture
def synthetic_video():
    """Generates a real, valid mp4 video with a scene transition using OpenCV."""
    fd, path = tempfile.mkstemp(suffix=".mp4")
    os.close(fd)

    # 100 frames, 20 fps, 160x120 pixels
    width = 160
    height = 120
    fps = 20.0
    
    # Try MP4V codec which is widely supported
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(path, fourcc, fps, (width, height))
    
    try:
        # First 50 frames: plain black frame
        for _ in range(50):
            frame = np.zeros((height, width, 3), dtype=np.uint8)
            writer.write(frame)
            
        # Last 50 frames: plain white frame (injecting a major scene change at frame 50!)
        for _ in range(50):
            frame = np.ones((height, width, 3), dtype=np.uint8) * 255
            writer.write(frame)
    finally:
        writer.release()

    yield path

    if os.path.exists(path):
        os.unlink(path)


def test_video_metadata_extraction(synthetic_video):
    # Process the generated synthetic video
    res = VideoProcessor.process_video_file(synthetic_video, sample_interval=0.5, threshold=0.1)

    assert "metadata" in res
    meta = res["metadata"]
    assert meta["width"] == 160
    assert meta["height"] == 120
    assert meta["fps"] == 20.0
    assert meta["frame_count"] == 100
    assert meta["duration_seconds"] == 5.0


def test_video_scene_change_detection(synthetic_video):
    # Process the generated synthetic video
    # 20 fps, sample_interval 0.5s means we sample every 10 frames (at frame 0, 10, 20, 30, 40, 50, 60, 70, 80, 90)
    # The scene change is at frame 50. Since frame 50 is white and frame 40 is black, frame 50 should trigger a scene change!
    res = VideoProcessor.process_video_file(synthetic_video, sample_interval=0.5, threshold=0.1)

    assert "keyframes" in res
    assert len(res["keyframes"]) > 0
    
    # Check if a scene change was detected around frame 50 (index 5 in sampled frames)
    scene_changes = [kf for kf in res["keyframes"] if kf["is_scene_change"]]
    assert len(scene_changes) == 1
    assert scene_changes[0]["frame_index"] == 50
    assert scene_changes[0]["timestamp"] == 2.5
