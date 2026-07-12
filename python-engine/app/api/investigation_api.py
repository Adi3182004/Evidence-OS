from fastapi import APIRouter, Depends, HTTPException, status, Request
from typing import Dict, Any, List, Optional
from pydantic import BaseModel

from app.core.auth import get_current_user, CaseAccessVerifier, generate_local_demo_token, verify_local_demo_token
from app.core.supabase_client import get_user_supabase
from app.services.investigation_orchestrator import InvestigationOrchestrator
from scripts.seed_case_zero import seed_case_zero
from app.core.config import settings

router = APIRouter(
    prefix="/api/v1/investigation",
    tags=["Investigation Intelligence"]
)

class InvestigationRunResponse(BaseModel):
    case_id: str
    started_time: str
    completed_time: str
    stages: List[str]
    trace: Dict[str, Any]
    findings: List[Dict[str, Any]]
    fused_events: List[Dict[str, Any]]

class ResetResponse(BaseModel):
    status: str
    message: str
    deleted_findings_count: int

class SeedResponse(BaseModel):
    status: str
    case_id: str
    message: str

@router.post(
    "/run/{case_id}",
    response_model=InvestigationRunResponse,
    summary="Run Case Zero timeline analysis and compile dynamic findings."
)
async def run_investigation_endpoint(
    case_id: str,
    request: Request,
    user: Dict[str, Any] = Depends(get_current_user),
    access_verified: str = Depends(CaseAccessVerifier())
):
    """
    Authenticate and run complete investigation logic for the specified case.
    Reconstructs the ChronoTwin timeline, detects discrepancies/gaps,
    evaluates confidence and writes findings to the database.
    """
    db = get_user_supabase(request)
    try:
        result = InvestigationOrchestrator.run_investigation(case_id, db=db)
        return result
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Investigation run failed: {str(e)}"
        )

@router.post(
    "/reset/{case_id}",
    response_model=ResetResponse,
    summary="Reset Case Zero investigation by removing all generated findings."
)
async def reset_investigation_endpoint(
    case_id: str,
    request: Request,
    user: Dict[str, Any] = Depends(get_current_user),
    access_verified: str = Depends(CaseAccessVerifier())
):
    """
    Clears all findings and generated timeline analysis metadata for a case.
    Does not touch source evidence documents.
    """
    db = get_user_supabase(request)
    try:
        # Fetch counts
        existing = db.table("analysis_findings").select("id").eq("case_id", case_id).execute()
        count = len(existing.data) if existing.data else 0
        
        # Perform deletion
        db.table("analysis_findings").delete().eq("case_id", case_id).execute()
        
        return ResetResponse(
            status="success",
            message=f"Successfully reset case {case_id}.",
            deleted_findings_count=count
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Reset case failed: {str(e)}"
        )

class ReportResponse(BaseModel):
    status: str
    report_id: str
    file_path: str
    url: str

@router.post(
    "/seed",
    response_model=SeedResponse,
    summary="Idempotently seed Case Zero (Operation Vanishing Ledger) under the current user's profile."
)
async def seed_case_zero_endpoint(
    request: Request,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Creates Case Zero and seeds initial evidence items, locations, badge log events,
    and relationships under the currently logged-in user profile.
    """
    db = get_user_supabase(request)
    try:
        case_id = seed_case_zero(db=db, dry_run=False)
        return SeedResponse(
            status="success",
            case_id=case_id,
            message="Successfully seeded Case Zero under your user profile."
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Seeding Case Zero failed: {str(e)}"
        )

@router.post(
    "/report/{case_id}",
    response_model=ReportResponse,
    summary="Generate a forensic HTML report from investigation findings."
)
async def generate_report_endpoint(
    case_id: str,
    request: Request,
    user: Dict[str, Any] = Depends(get_current_user),
    access_verified: str = Depends(CaseAccessVerifier())
):
    """
    Retrieves case data, findings, and timeline records to build a beautifully-styled,
    fully-grounded HTML report. Saves report to server disk.
    """
    import os
    import uuid
    from datetime import datetime, timezone
    db = get_user_supabase(request)
    try:
        # Load data
        case_resp = db.table("cases").select("*").eq("id", case_id).single().execute()
        if not case_resp.data:
            raise HTTPException(status_code=404, detail="Case not found")
        case_data = case_resp.data

        evidence_resp = db.table("evidence").select("*").eq("case_id", case_id).execute()
        evidence = evidence_resp.data or []

        findings_resp = db.table("analysis_findings").select("*").eq("case_id", case_id).execute()
        findings = findings_resp.data or []

        timeline_resp = db.table("timeline_events").select("*").eq("case_id", case_id).execute()
        timeline = timeline_resp.data or []

        # Generate HTML content
        title = case_data.get("title", "EvidenceOS Investigation")
        code = case_data.get("code", "N/A")
        priority = case_data.get("priority", "medium")
        status_val = case_data.get("status", "active")
        
        # Build list items and table rows
        ev_rows = ""
        for ev in evidence:
            ev_rows += f"""
            <tr>
                <td><strong>{ev.get('name')}</strong><br><small>{ev.get('id')}</small></td>
                <td>{ev.get('kind')}</td>
                <td><code style="word-break: break-all;">{ev.get('hash') or 'N/A'}</code></td>
                <td>{ev.get('size', 0)} bytes</td>
                <td>{ev.get('ai_summary') or 'Not analyzed yet'}</td>
            </tr>
            """

        findings_cards = ""
        for f in findings:
            severity_class = f"severity-{f.get('severity', 'medium')}"
            findings_cards += f"""
            <div class="finding-card {severity_class}">
                <h3>{f.get('title')}</h3>
                <div class="finding-meta">
                    <span class="badge">Severity: {f.get('severity')}</span>
                    <span class="badge">Confidence: {f.get('confidence')}%</span>
                    <span class="badge">Kind: {f.get('kind')}</span>
                </div>
                <p>{f.get('description')}</p>
                <div class="provenance-section">
                    <strong>Evidence Backing:</strong> {', '.join(f.get('evidence_ids', []))}
                </div>
            </div>
            """

        timeline_items = ""
        for t in timeline:
            timeline_items += f"""
            <div class="timeline-item">
                <div class="timeline-time">{t.get('ts')}</div>
                <div class="timeline-content">
                    <h4>{t.get('title')}</h4>
                    <p><strong>Actor:</strong> {t.get('actor') or 'System'} | <strong>Location:</strong> {t.get('location') or 'Virtual'}</p>
                    <p>{t.get('description')}</p>
                </div>
            </div>
            """

        html_template = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>{title} - Investigation Report</title>
    <style>
        body {{
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background-color: #0d0f12;
            color: #e2e8f0;
            padding: 40px;
            max-width: 1000px;
            margin: 0 auto;
            line-height: 1.6;
        }}
        h1, h2, h3, h4 {{
            color: #ffffff;
            border-bottom: 1px solid #1e293b;
            padding-bottom: 8px;
        }}
        .header {{
            background: linear-gradient(135deg, #1e1b4b 0%, #311042 100%);
            border: 1px solid #3730a3;
            border-radius: 12px;
            padding: 30px;
            margin-bottom: 40px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
        }}
        .header h1 {{
            margin-top: 0;
            border: none;
            padding: 0;
        }}
        .meta-grid {{
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 20px;
            margin-top: 20px;
        }}
        .meta-item {{
            background-color: rgba(255, 255, 255, 0.05);
            padding: 12px;
            border-radius: 6px;
            text-align: center;
        }}
        .meta-item span {{
            display: block;
            font-size: 11px;
            color: #94a3b8;
            text-transform: uppercase;
        }}
        .meta-item strong {{
            font-size: 16px;
            color: #f1f5f9;
        }}
        table {{
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 40px;
            background-color: #111827;
            border-radius: 8px;
            overflow: hidden;
            border: 1px solid #1f2937;
        }}
        th, td {{
            padding: 12px 15px;
            text-align: left;
            border-bottom: 1px solid #1f2937;
        }}
        th {{
            background-color: #1f2937;
            color: #f3f4f6;
            text-transform: uppercase;
            font-size: 12px;
        }}
        .finding-card {{
            background-color: #111827;
            border-left: 5px solid #6366f1;
            padding: 20px;
            margin-bottom: 20px;
            border-radius: 0 8px 8px 0;
            border-top: 1px solid #1f2937;
            border-right: 1px solid #1f2937;
            border-bottom: 1px solid #1f2937;
        }}
        .finding-card.severity-high, .finding-card.severity-critical {{
            border-left-color: #ef4444;
        }}
        .finding-card.severity-medium {{
            border-left-color: #f59e0b;
        }}
        .finding-meta {{
            margin: 10px 0;
        }}
        .badge {{
            background-color: #1f2937;
            color: #d1d5db;
            padding: 4px 8px;
            font-size: 11px;
            border-radius: 4px;
            margin-right: 8px;
            font-weight: bold;
        }}
        .provenance-section {{
            font-size: 12px;
            color: #94a3b8;
            margin-top: 10px;
            background-color: rgba(255, 255, 255, 0.02);
            padding: 8px;
            border-radius: 4px;
        }}
        .timeline-item {{
            display: flex;
            margin-bottom: 20px;
            border-bottom: 1px solid #1f2937;
            padding-bottom: 15px;
        }}
        .timeline-time {{
            min-width: 200px;
            color: #6366f1;
            font-weight: bold;
            font-size: 14px;
        }}
        .timeline-content h4 {{
            margin: 0 0 5px 0;
            border: none;
            padding: 0;
        }}
        .timeline-content p {{
            margin: 0 0 5px 0;
            font-size: 13px;
        }}
    </style>
</head>
<body>
    <div class="header">
        <h1>{title}</h1>
        <div class="meta-grid">
            <div class="meta-item">
                <span>Code</span>
                <strong>{code}</strong>
            </div>
            <div class="meta-item">
                <span>Priority</span>
                <strong>{priority}</strong>
            </div>
            <div class="meta-item">
                <span>Status</span>
                <strong>{status_val}</strong>
            </div>
            <div class="meta-item">
                <span>Date Generated</span>
                <strong>{datetime.now(timezone.utc).strftime('%Y-%m-%d')}</strong>
            </div>
        </div>
    </div>

    <h2>Evidence Inventory</h2>
    <table>
        <thead>
            <tr>
                <th>Document / ID</th>
                <th>Kind</th>
                <th>SHA-256 Hash</th>
                <th>File Size</th>
                <th>Forensic AI Summary</th>
            </tr>
        </thead>
        <tbody>
            {ev_rows}
        </tbody>
    </table>

    <h2>Key Forensic Findings</h2>
    <div class="findings-container">
        {findings_cards}
    </div>

    <h2>Fused ChronoTwin Timeline</h2>
    <div class="timeline-container">
        {timeline_items}
    </div>

    <h2>Report Metadata & Limitations</h2>
    <p>This document is automatically generated by the EvidenceOS forensic orchestrator. The timeline reconstructions, connection clusters, and contradictions were mapped using direct logical joins across access logs, chat communications, and network graphs. Scene changes were computed directly using OpenCV HSV correlations.</p>
</body>
</html>
        """

        # Save to disk
        reports_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data", "reports"))
        os.makedirs(reports_dir, exist_ok=True)
        report_filename = f"report_{case_id}_{int(datetime.now(timezone.utc).timestamp())}.html"
        report_file_path = os.path.join(reports_dir, report_filename)

        with open(report_file_path, "w", encoding="utf-8") as f:
            f.write(html_template)

        report_id = str(uuid.uuid4())
        # Insert report into DB
        report_payload = {
            "id": report_id,
            "case_id": case_id,
            "title": f"Investigation Report - {title}",
            "status": "completed",
            "summary": f"Full forensic report compiling {len(findings)} key findings.",
            "file_path": f"data/reports/{report_filename}",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        db.table("reports").insert(report_payload).execute()

        return ReportResponse(
            status="success",
            report_id=report_id,
            file_path=report_payload["file_path"],
            url=f"/api/v1/investigation/download-report/{report_filename}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Report generation failed: {str(e)}"
        )

from fastapi.responses import FileResponse

@router.get("/download-report/{filename:path}", summary="Download a generated HTML report or local evidence file.")
async def download_report_endpoint(filename: str):
    import os
    # 1. Try to resolve as a report in data/reports
    reports_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data", "reports"))
    report_file_path = os.path.join(reports_dir, filename)
    if os.path.exists(report_file_path):
        media = "text/html" if filename.endswith(".html") else "application/octet-stream"
        return FileResponse(report_file_path, media_type=media, filename=os.path.basename(filename))
        
    # 2. Try to resolve as local evidence in app/datasets
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    evidence_file_path = os.path.abspath(os.path.join(base_dir, "app", "datasets", filename))
    if os.path.exists(evidence_file_path):
        import mimetypes
        media_type, _ = mimetypes.guess_type(evidence_file_path)
        if not media_type:
            media_type = "application/octet-stream"
        
        try:
            with open(evidence_file_path, "rb") as f:
                header = f.read(4)
                if header == b"\x1a\x45\xdf\xa3":
                    media_type = "video/webm"
        except Exception:
            pass
        
        is_media = any(kind in media_type for kind in ["video", "audio", "image", "pdf"])
        if is_media:
            return FileResponse(
                evidence_file_path,
                media_type=media_type,
                content_disposition_type="inline"
            )
        return FileResponse(evidence_file_path, media_type=media_type, filename=os.path.basename(filename))
        
    raise HTTPException(status_code=404, detail=f"File not found: {filename}")

class QueryPayload(BaseModel):
    table: str
    select: str = "*"
    eq: Optional[Dict[str, Any]] = None
    in_: Optional[Dict[str, List[Any]]] = None
    order: Optional[str] = None
    limit: Optional[int] = None
    single: bool = False
    or_: Optional[str] = None

    model_config = {
        "populate_by_name": True,
        "protected_namespaces": (),
    }

    # Custom init to handle 'or' and 'in' keys from incoming JSON
    def __init__(self, **data: Any):
        if "or" in data:
            data["or_"] = data.pop("or")
        if "in" in data:
            data["in_"] = data.pop("in")
        super().__init__(**data)

@router.post("/query", summary="Execute query against local SQLite in local demo mode.")
async def query_sqlite_endpoint(
    payload: QueryPayload,
    request: Request,
    user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Query endpoint to route frontend table selects to local SQLite database in demo mode.
    """
    if settings.EVIDENCEOS_MODE != "local_demo":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Query routing is only permitted in local_demo mode"
        )
    db = get_user_supabase(request)
    try:
        builder = db.table(payload.table).select(payload.select)
        if payload.eq:
            for k, v in payload.eq.items():
                builder = builder.eq(k, v)
        if payload.in_:
            for k, v in payload.in_.items():
                builder = builder.in_(k, v)
        if payload.or_:
            builder = builder.or_(payload.or_)
        if payload.order:
            descending = False
            col = payload.order
            if "." in payload.order:
                col, order_type = payload.order.split(".", 1)
                descending = order_type.lower() == "desc"
            builder = builder.order(col, descending=descending)
        if payload.limit:
            builder = builder.limit(payload.limit)
        if payload.single:
            builder = builder.single()
        res = builder.execute()
        if res.error:
            raise res.error
        return {"data": res.data}
    except Exception as e:
        import traceback
        print(f"[EVIDENCE OS ERROR] query_sqlite_endpoint failed on table {payload.table}: {e}")
        traceback.print_exc()
        if "no such table" in str(e).lower():
            return {"data": []}
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database query failed: {str(e)}"
        )


auth_router = APIRouter(
    prefix="/api/v1/auth",
    tags=["Local Auth Proxy"]
)


class LoginRequest(BaseModel):
    email: str
    password: str

class SignupRequest(BaseModel):
    email: str
    password: str
    display_name: str
    organization: str

@auth_router.post("/login", summary="Login route for local demo mode.")
async def local_auth_login(payload: LoginRequest):
    if settings.EVIDENCEOS_MODE != "local_demo":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Auth proxy routing is only permitted in local_demo mode"
        )
    import hashlib
    from app.core.supabase_client import get_supabase
    db = get_supabase()
    res = db.table("local_auth_users").select("*").eq("email", payload.email).execute()
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials. User does not exist in Local Demo database."
        )
    
    user = res.data[0]
    salt = user.get("salt", "")
    m = hashlib.sha256()
    m.update(salt.encode("utf-8") + payload.password.encode("utf-8"))
    hashed = m.hexdigest()
    
    if hashed != user.get("password_hash"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials. Password verification failed."
        )
        
    user_id = user.get("id")
    access_token = generate_local_demo_token(user_id)
    
    return {
        "data": {
            "user": {
                "id": user_id,
                "email": user.get("email"),
                "user_metadata": {
                    "display_name": user.get("display_name"),
                    "role": "Senior Investigation Analyst" if "analyst" in user.get("email") else "Recruiter Test",
                    "organization": user.get("organization")
                }
            },
            "session": {
                "access_token": access_token,
                "user": {
                    "id": user_id,
                    "email": user.get("email"),
                    "user_metadata": {
                        "display_name": user.get("display_name"),
                        "role": "Senior Investigation Analyst" if "analyst" in user.get("email") else "Recruiter Test",
                        "organization": user.get("organization")
                    }
                }
            }
        }
    }

@auth_router.post("/signup", summary="Signup route for local demo mode.")
async def local_auth_signup(payload: SignupRequest):
    if settings.EVIDENCEOS_MODE != "local_demo":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Auth proxy routing is only permitted in local_demo mode"
        )
    import hashlib
    import uuid
    import os
    from app.core.supabase_client import get_supabase
    db = get_supabase()
    
    res = db.table("local_auth_users").select("*").eq("email", payload.email).execute()
    if res.data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Account already exists for this email address."
        )
        
    user_uuid = str(uuid.uuid4())
    salt = os.urandom(16).hex()
    m = hashlib.sha256()
    m.update(salt.encode("utf-8") + payload.password.encode("utf-8"))
    password_hash = m.hexdigest()
    
    new_user = {
        "id": user_uuid,
        "email": payload.email,
        "password_hash": password_hash,
        "salt": salt,
        "display_name": payload.display_name,
        "organization": payload.organization,
        "created_at": "2026-07-10T00:00:00Z"
    }
    
    db.table("local_auth_users").insert(new_user).execute()
    
    try:
        db.table("profiles").upsert({
            "id": user_uuid,
            "display_name": payload.display_name,
            "organization": payload.organization,
            "email": payload.email,
            "created_at": "2026-07-10T00:00:00Z"
        }).execute()
    except Exception:
        pass
        
    access_token = generate_local_demo_token(user_uuid)
    
    return {
        "data": {
            "user": {
                "id": user_uuid,
                "email": payload.email,
                "user_metadata": {
                    "display_name": payload.display_name,
                    "role": "Recruiter Test",
                    "organization": payload.organization
                }
            },
            "session": {
                "access_token": access_token,
                "user": {
                    "id": user_uuid,
                    "email": payload.email,
                    "user_metadata": {
                        "display_name": payload.display_name,
                        "role": "Recruiter Test",
                        "organization": payload.organization
                    }
                }
            }
        }
    }

@auth_router.post("/verify", summary="Verify local demo session token")
@auth_router.get("/verify", summary="Verify local demo session token")
async def local_auth_verify(request: Request):
    if settings.EVIDENCEOS_MODE != "local_demo":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Auth proxy routing is only permitted in local_demo mode"
        )
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="No authorization header or invalid format"
        )
    token = auth_header.split(" ")[1]
    
    user_data = verify_local_demo_token(token)
    if not user_data:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or forged session token"
        )
        
    # Get profile details from db
    from app.core.supabase_client import get_supabase
    db = get_supabase()
    res = db.table("local_auth_users").select("*").eq("id", user_data["id"]).execute()
    user = res.data[0] if res.data else {}
    
    return {
        "data": {
            "user": {
                "id": user_data["id"],
                "email": user_data["email"],
                "user_metadata": {
                    "display_name": user.get("display_name", "Demo User"),
                    "role": "Senior Investigation Analyst" if "analyst" in user_data["email"] else "Recruiter Test",
                    "organization": user.get("organization", "Evidence OS")
                }
            },
            "session": {
                "access_token": token,
                "user": {
                    "id": user_data["id"],
                    "email": user_data["email"],
                    "user_metadata": {
                        "display_name": user.get("display_name", "Demo User"),
                        "role": "Senior Investigation Analyst" if "analyst" in user_data["email"] else "Recruiter Test",
                        "organization": user.get("organization", "Evidence OS")
                    }
                }
            }
        }
    }


