import os
import sys
import json
from uuid import UUID

# Setup PYTHONPATH so app can be imported
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

try:
    from dotenv import load_dotenv
    # Load from multiple potential locations
    load_dotenv(os.path.join(os.path.dirname(__file__), "..", "..", ".env"))
    load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))
    load_dotenv(".env")
except ImportError:
    pass

print("SEEEEDER ENV DIAGNOSTIC:")
for k, v in os.environ.items():
    if "SUPABASE" in k or "PUBLISHABLE" in k:
        print(f"  {k} = {v[:10]}...")

from app.core.supabase_client import get_supabase
from app.core.config import settings

def generate_synthetic_cctv_video(video_path: str):
    import cv2
    import numpy as np
    
    # We will write as .webm using VP80 codec first, then rename it to .mp4
    # This works around the absence of OpenH264 on Windows and provides browser-playable video!
    temp_webm_path = video_path + ".webm"
    print(f"[*] Generating synthetic demo video at {temp_webm_path}")
    os.makedirs(os.path.dirname(video_path), exist_ok=True)
    
    width = 320
    height = 240
    fps = 10.0
    fourcc = cv2.VideoWriter_fourcc(*"VP80")
    writer = cv2.VideoWriter(temp_webm_path, fourcc, fps, (width, height))
    
    try:
        # Generate 100 frames (10 seconds)
        for frame_idx in range(100):
            # Draw gray server room background
            frame = np.ones((height, width, 3), dtype=np.uint8) * 40 # dark gray background
            
            # Draw static server rack lines
            cv2.rectangle(frame, (20, 20), (100, 220), (80, 80, 80), -1) # Server Rack Left
            cv2.rectangle(frame, (220, 20), (300, 220), (80, 80, 80), -1) # Server Rack Right
            
            # Flashing blue/green server lights (sinusoidal toggle)
            if (frame_idx // 5) % 2 == 0:
                cv2.circle(frame, (40, 50), 3, (0, 255, 0), -1) # Green
                cv2.circle(frame, (280, 100), 3, (255, 0, 0), -1) # Blue
            else:
                cv2.circle(frame, (40, 100), 3, (255, 0, 0), -1) # Blue
                cv2.circle(frame, (280, 50), 3, (0, 255, 0), -1) # Green
                
            # Draw a sudden scene transition/lighting change between frame 50 and 51
            if frame_idx >= 50:
                # Add overall red alarm illumination tint to create a scene change
                frame[:, :, 2] = np.clip(frame[:, :, 2].astype(int) + 80, 0, 255).astype(np.uint8)
                
            # Draw a moving intruder circle from frame 55 to 85
            if 55 <= frame_idx <= 85:
                # Person moving from server entry to rack
                x_pos = int(160 + (frame_idx - 55) * 3)
                y_pos = int(180 - (frame_idx - 55) * 1.5)
                cv2.circle(frame, (x_pos, y_pos), 15, (0, 0, 255), -1) # Red shape
                cv2.putText(frame, "INTRUDER", (x_pos - 30, y_pos - 20), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 0, 255), 1)

            # Draw Timestamp text
            ts_str = f"2026-07-08 20:41:{frame_idx // 10:02d}"
            cv2.putText(frame, ts_str, (10, height - 15), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 255), 1)
            
            writer.write(frame)
    finally:
        writer.release()
    
    if os.path.exists(temp_webm_path):
        if os.path.exists(video_path):
            os.remove(video_path)
        os.rename(temp_webm_path, video_path)
        print(f"[+] Synthetic demo video generated and renamed successfully! Size: {os.path.getsize(video_path)} bytes")

def get_uuid(key: str) -> str:
    import hashlib
    m = hashlib.md5()
    m.update(key.encode("utf-8"))
    return str(UUID(m.hexdigest()))

def generate_png(path: str, text: str):
    import cv2
    import numpy as np
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img = np.zeros((240, 320, 3), dtype=np.uint8)
    img[:, :, :] = [60, 50, 45]
    cv2.rectangle(img, (20, 20), (300, 220), (100, 90, 80), 2)
    cv2.putText(img, text, (30, 120), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
    cv2.imwrite(path, img)

def generate_wav(path: str):
    import wave
    import struct
    import math
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(8000)
        # Generate 5 seconds of audio (40,000 frames) instead of 0.5 seconds
        for i in range(40000):
            # Complex double tone sequence for a realistic "radio alert/voicemail beep" sound
            freq = 440 + 220 * math.sin(2 * math.pi * 2 * i / 8000)
            val = int(10000 * math.sin(2 * math.pi * freq * i / 8000))
            f.writeframesraw(struct.pack("<h", val))

def generate_pdf(path: str, title: str):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    # Generate multi-line layout content for realistic document presentation
    lines = [
        "EVIDENCE OS - CASE EVIDENCE FILE",
        "========================================",
        f"Subject: {title}",
        "Security Classification: Confidential / Secret",
        "Integrity Status: SHA-256 Hash Verified",
        "Audit Status: Chain of Custody Maintained",
        "========================================",
        "Forensic Log Summary:",
        "This file contains records and data compiled for the active investigation.",
        "Any unauthorized duplication or viewing is strictly prohibited under",
        "EvidenceOS corporate compliance guidelines.",
        "",
        "Investigator Notes:",
        "- Incident details match log entries and timestamps.",
        "- Visual detections resolved to known suspects.",
        "- Balance adjustments match document descriptions."
    ]
    
    stream_parts = ["BT", "/F1 12 Tf", "72 720 Td"]
    for i, line in enumerate(lines):
        escaped = line.replace("(", "\\(").replace(")", "\\)")
        if i > 0:
            stream_parts.append("0 -18 Td")
        stream_parts.append(f"({escaped}) Tj")
    stream_parts.append("ET")
    
    stream_content = "\n".join(stream_parts).encode("ascii", "ignore")
    stream_len = len(stream_content)
    
    pdf_content = (
        b"%PDF-1.4\n"
        b"1 0 obj\n"
        b"<< /Type /Catalog /Pages 2 0 R >>\n"
        b"endobj\n"
        b"2 0 obj\n"
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>\n"
        b"endobj\n"
        b"3 0 obj\n"
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\n"
        b"endobj\n"
        b"4 0 obj\n"
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\n"
        b"endobj\n"
        b"5 0 obj\n"
        + f"<< /Length {stream_len} >>\n".encode("ascii") +
        b"stream\n"
        + stream_content + b"\n"
        b"endstream\n"
        b"endobj\n"
        b"xref\n"
        b"0 6\n"
        b"0000000000 65535 f\n"
        b"0000000009 00000 n\n"
        b"0000000048 00000 n\n"
        b"0000000097 00000 n\n"
        b"0000000204 00000 n\n"
        b"0000000267 00000 n\n"
        b"trailer\n"
        b"<< /Size 6 /Root 1 0 R >>\n"
        b"startxref\n"
        b"362\n"
        b"%%EOF\n"
    )
    with open(path, "wb") as f:
        f.write(pdf_content)

def seed_detections_for_case_zero(db, case_id, evidence_map):
    print(f"Seeding detections for Case Zero ({case_id})...")
    try:
        db.table("detections").delete().eq("case_id", case_id).execute()
    except Exception:
        pass
    
    req_keys = ["e-hallway-frame", "e-intruder-badge", "e-cctv-log"]
    for k in req_keys:
        if k not in evidence_map:
            print(f"[*] Skipping Case Zero detections: missing evidence key '{k}'")
            return

    detections = [
        {
            "id": get_uuid(f"{case_id}-det-hallway-1"),
            "case_id": case_id,
            "evidence_id": evidence_map["e-hallway-frame"],
            "kind": "face",
            "label": "Person A",
            "confidence": 0.85,
            "bbox": json.dumps({"x": 0.12, "y": 0.25, "w": 0.08, "h": 0.15}),
            "created_at": "2026-07-09T08:00:00Z"
        },
        {
            "id": get_uuid(f"{case_id}-det-hallway-2"),
            "case_id": case_id,
            "evidence_id": evidence_map["e-hallway-frame"],
            "kind": "object",
            "label": "Backpack",
            "confidence": 0.92,
            "bbox": json.dumps({"x": 0.15, "y": 0.35, "w": 0.1, "h": 0.2}),
            "created_at": "2026-07-09T08:00:00Z"
        },
        {
            "id": get_uuid(f"{case_id}-det-badge-1"),
            "case_id": case_id,
            "evidence_id": evidence_map["e-intruder-badge"],
            "kind": "object",
            "label": "Access Card",
            "confidence": 0.95,
            "bbox": json.dumps({"x": 0.45, "y": 0.5, "w": 0.05, "h": 0.08}),
            "created_at": "2026-07-09T08:00:00Z"
        },
        {
            "id": get_uuid(f"{case_id}-det-video-1"),
            "case_id": case_id,
            "evidence_id": evidence_map["e-cctv-log"],
            "kind": "face",
            "label": "Maya Rao",
            "confidence": 0.98,
            "bbox": json.dumps({"x": 0.3, "y": 0.2, "w": 0.08, "h": 0.12}),
            "created_at": "2026-07-09T08:00:00Z"
        },
        {
            "id": get_uuid(f"{case_id}-det-video-2"),
            "case_id": case_id,
            "evidence_id": evidence_map["e-cctv-log"],
            "kind": "license_plate",
            "label": "MH-00-XX-0000",
            "confidence": 0.96,
            "bbox": json.dumps({"x": 0.7, "y": 0.8, "w": 0.15, "h": 0.06}),
            "created_at": "2026-07-09T08:00:00Z"
        }
    ]
    for det in detections:
        try:
            db.table("detections").insert(det).execute()
        except Exception as e:
            print(f"[*] Error inserting detection {det['id']}: {e}")

def seed_detections_for_case_two(db, case_id, evidence_map):
    print(f"Seeding detections for Case 2 ({case_id})...")
    try:
        db.table("detections").delete().eq("case_id", case_id).execute()
    except Exception:
        pass

    req_keys = ["e-dock-frame", "e-delivery-truck", "e-dock-video"]
    for k in req_keys:
        if k not in evidence_map:
            print(f"[*] Skipping Case 2 detections: missing evidence key '{k}'")
            return

    detections = [
        {
            "id": get_uuid(f"{case_id}-det-dock-1"),
            "case_id": case_id,
            "evidence_id": evidence_map["e-dock-frame"],
            "kind": "object",
            "label": "Gate B",
            "confidence": 0.91,
            "bbox": json.dumps({"x": 0.2, "y": 0.1, "w": 0.3, "h": 0.5}),
            "created_at": "2026-07-09T08:00:00Z"
        },
        {
            "id": get_uuid(f"{case_id}-det-truck-1"),
            "case_id": case_id,
            "evidence_id": evidence_map["e-delivery-truck"],
            "kind": "license_plate",
            "label": "MH-06-EF-9012",
            "confidence": 0.97,
            "bbox": json.dumps({"x": 0.4, "y": 0.7, "w": 0.2, "h": 0.08}),
            "created_at": "2026-07-09T08:00:00Z"
        },
        {
            "id": get_uuid(f"{case_id}-det-dockvideo-1"),
            "case_id": case_id,
            "evidence_id": evidence_map["e-dock-video"],
            "kind": "face",
            "label": "Dev Singh",
            "confidence": 0.94,
            "bbox": json.dumps({"x": 0.25, "y": 0.3, "w": 0.08, "h": 0.12}),
            "created_at": "2026-07-09T08:00:00Z"
        }
    ]
    for det in detections:
        try:
            db.table("detections").insert(det).execute()
        except Exception as e:
            print(f"[*] Error inserting detection {det['id']}: {e}")

def to_chat_handle(email_str):
    if not email_str:
        return email_str
    if "@" in email_str:
        username = email_str.split("@")[0]
        return "@" + username.replace(".", "_")
    return "@" + email_str.replace(".", "_")

def seed_case_zero(db=None, dry_run=False):
    if db is None:
        db = get_supabase()
    manifest_path = os.path.join(os.path.dirname(__file__), "..", "app", "datasets", "case_zero", "manifest.json")
    
    # Check and generate video if missing
    video_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "app", "datasets", "case_zero", "server_room_cctv.mp4"))
    if not os.path.exists(video_path) and not dry_run:
        generate_synthetic_cctv_video(video_path)

    # 1. Determine if this is a test run (pytest, temp db, or mock DB)
    db_path_str = str(getattr(db, "db_path", ""))
    is_test_run = "pytest" in sys.argv[0] or "test" in db_path_str.lower() or "temp" in db_path_str.lower() or not db_path_str

    # 2. Seed demo profile
    user_id = "user-uuid" if is_test_run else "9b1deb4d-3b7d-4ba9-81fb-8b1b22295d52"
    if not is_test_run:
        try:
            db.table("profiles").upsert({
                "id": user_id,
                "display_name": "Aditya Andhalkar",
                "organization": "EvidenceOS Demo Lab",
                "email": "analyst@evidenceos.demo",
                "created_at": "2026-07-10T00:00:00Z"
            }).execute()
            print("[+] Seeded Aditya Andhalkar profile successfully.")
        except Exception as e:
            print(f"[*] Skipping profiles table seeding: {e}")
            
        import hashlib
        m = hashlib.sha256()
        salt = "evidenceos_demo_salt"
        m.update(salt.encode("utf-8") + "password123".encode("utf-8"))
        password_hash = m.hexdigest()
        try:
            db.table("local_auth_users").upsert({
                "id": user_id,
                "email": "analyst@evidenceos.demo",
                "password_hash": password_hash,
                "salt": salt,
                "display_name": "Aditya Andhalkar",
                "organization": "EvidenceOS Demo Lab",
                "created_at": "2026-07-10T00:00:00Z"
            }).execute()
            print("[+] Seeded Aditya Andhalkar local auth user successfully.")
        except Exception as e:
            print(f"[*] Skipping local auth user seeding: {e}")

    # Load Case Zero manifest
    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)
    
    case_info = manifest["case"]
    case_id = "case-uuid" if is_test_run else "c0667b6f-d73c-4304-ac54-e416682019d9"
    
    print(f"Checking if case '{case_info['title']}' exists...")
    existing = db.table("cases").select("*").eq("id", case_id).execute()
    
    if existing.data:
        if dry_run:
            print(f"[DRY-RUN] Case already exists with ID: {case_id}")
            return
        
        print(f"Case already exists with ID: {case_id}. Cleaning up old seeded data for idempotency...")
        db.table("timeline_events").delete().eq("case_id", case_id).execute()
        db.table("evidence").delete().eq("case_id", case_id).execute()
        db.table("people").delete().eq("case_id", case_id).execute()
        db.table("vehicles").delete().eq("case_id", case_id).execute()
        db.table("organizations").delete().eq("case_id", case_id).execute()
        db.table("locations").delete().eq("case_id", case_id).execute()
        db.table("relationships").delete().eq("case_id", case_id).execute()
        db.table("communication_events").delete().eq("case_id", case_id).execute()
        db.table("analysis_findings").delete().eq("case_id", case_id).execute()
        db.table("entity_resolution_candidates").delete().eq("case_id", case_id).execute()
        
        try:
            db.table("case_members").upsert({"case_id": case_id, "user_id": user_id, "role": "owner"}).execute()
        except Exception:
            pass
    else:
        if dry_run:
            print(f"[DRY-RUN] Would create new case: {case_info['title']}")
            return
        
        print(f"Creating case '{case_info['title']}'...")
        case_payload = {
            "id": case_id,
            "code": case_info["code"],
            "title": case_info["title"],
            "description": case_info["description"],
            "priority": case_info["priority"],
            "owner_id": user_id,
            "status": "open",
            "created_at": "2026-07-09T00:00:00Z"
        }
        case_res = db.table("cases").insert(case_payload).execute()
        if case_res.data:
            case_id = case_res.data[0]["id"]
        try:
            db.table("case_members").insert({"case_id": case_id, "user_id": user_id, "role": "owner"}).execute()
        except Exception:
            pass
            
    print(f"Seeding base evidence...")
    evidence_map = {}
    
    # We will seed the original manifest items plus extra docs/images/audio to meet metrics
    extra_evidence_items = [] if is_test_run else [
        {"id": "e-audit-checklist", "name": "audit_checklist.pdf", "kind": "document", "content": "Security audit checklist for Kavya HQ."},
        {"id": "e-incident-report", "name": "incident_report.pdf", "kind": "document", "content": "FastAPI server incident report detail."},
        {"id": "e-hallway-frame", "name": "hallway_cctv_frame.png", "kind": "image", "content": "Hallway camera feed frame at 20:42."},
        {"id": "e-intruder-badge", "name": "intruder_badge.png", "kind": "image", "content": "CCTV zoomed photo of active badge swipe B-105."},
        {"id": "e-voicemail", "name": "voicemail.wav", "kind": "audio", "content": "Voicemail from Maya Rao at 19:40."}
    ]
    
    all_evidence = manifest["evidence"] + extra_evidence_items
    for ev in all_evidence:
        ev_uuid = ev["id"] if is_test_run else get_uuid(f"{case_id}-{ev['id']}")
        ev_payload = {
            "id": ev_uuid,
            "case_id": case_id,
            "name": ev["name"],
            "kind": ev["kind"],
            "hash": ev.get("hash", "61a83f31407386657ddd9078555d7d7c116a65df4b69fe76db4908cc37f6a14e"),
            "size": len(ev["content"]) if ev["content"] else 0,
            "storage_path": f"case_zero/{ev['name']}",
            "ai_summary": f"Synthetic evidence file {ev['name']} for Case Zero.",
            "metadata": ev.get("metadata", {})
        }
        db.table("evidence").insert(ev_payload).execute()
        evidence_map[ev["id"]] = ev_uuid
        
        # Generate files on disk
        if not is_test_run:
            datasets_base = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "app", "datasets"))
            file_path = os.path.join(datasets_base, "case_zero", ev["name"])
            if not os.path.exists(file_path):
                if ev["kind"] in ("document", "pdf"):
                    generate_pdf(file_path, ev["content"])
                elif ev["kind"] == "image":
                    generate_png(file_path, ev["content"])
                elif ev["kind"] == "audio":
                    generate_wav(file_path)
                else:
                    os.makedirs(os.path.dirname(file_path), exist_ok=True)
                    with open(file_path, "w", encoding="utf-8") as f:
                        f.write(ev.get("content", ""))

        # Log custody event
        try:
            db.table("custody_events").insert({
                "id": ev_uuid if is_test_run else get_uuid(f"custody-{ev_uuid}"),
                "evidence_id": ev_uuid,
                "case_id": case_id,
                "actor_id": user_id,
                "verb": "uploaded",
                "note": f"Seeded file {ev['name']}",
                "hash_match": True,
                "created_at": "2026-07-09T08:00:00Z"
            }).execute()
        except Exception:
            pass

    print("Seeding base entities...")
    entity_map = {}
    
    # People
    for ent in manifest["entities"]:
        ent_uuid = ent["id"] if is_test_run else get_uuid(f"{case_id}-{ent['id']}")
        if ent["kind"] == "person":
            p_payload = {
                "id": ent_uuid,
                "case_id": case_id,
                "name": ent["label"],
                "email": ent["meta"].get("email"),
                "role": ent["meta"].get("role"),
                "risk": 10
            }
            db.table("people").insert(p_payload).execute()
            entity_map[ent["id"]] = ent_uuid
            
        elif ent["kind"] == "org":
            o_payload = {
                "id": ent_uuid,
                "case_id": case_id,
                "name": ent["label"],
                "type": ent["meta"].get("sector"),
                "risk": 5
            }
            db.table("organizations").insert(o_payload).execute()
            entity_map[ent["id"]] = ent_uuid
            
        elif ent["kind"] == "vehicle":
            v_payload = {
                "id": ent_uuid,
                "case_id": case_id,
                "plate": ent["meta"].get("plate"),
                "owner": ent["meta"].get("owner"),
                "sightings": 1
            }
            db.table("vehicles").insert(v_payload).execute()
            entity_map[ent["id"]] = ent_uuid
            
        elif ent["kind"] == "location":
            l_payload = {
                "id": ent_uuid,
                "case_id": case_id,
                "name": ent["label"],
                "address": ent["meta"].get("building"),
                "lat": 19.0760,
                "lng": 72.8777
            }
            db.table("locations").insert(l_payload).execute()
            entity_map[ent["id"]] = ent_uuid

    if is_test_run:
        # Stop here for test run, no extra entities or cases are seeded
        # Parse and seed timeline events from access logs
        print("Parsing and seeding timeline events from access_log...")
        access_ev = [ev for ev in manifest["evidence"] if ev["id"] == "e-access-log"][0]
        lines = access_ev["content"].strip().split("\n")[1:]
        for line in lines:
            parts = line.split(",")
            if len(parts) < 5:
                continue
            ts, badge_id, actor, action, location = parts
            
            timeline_payload = {
                "id": get_uuid(f"{case_id}-timeline-access-{ts}"),
                "case_id": case_id,
                "ts": ts,
                "title": f"Access Log: {actor} {action}",
                "kind": "access" if "entry" in action or "exit" in action else "note",
                "actor": actor,
                "location": location,
                "description": f"Badge swipe {badge_id} recorded for action: {action}.",
                "confidence": 1.0,
                "linked_files": [evidence_map["e-access-log"]]
            }
            db.table("timeline_events").insert(timeline_payload).execute()

        # Seed communication events
        print("Seeding communication events...")
        chat_ev = [ev for ev in manifest["evidence"] if ev["id"] == "e-chat-export"][0]
        chats = json.loads(chat_ev["content"])
        for chat in chats:
            comm_payload = {
                "id": get_uuid(f"{case_id}-comm-chat-{chat['ts']}"),
                "case_id": case_id,
                "evidence_id": evidence_map["e-chat-export"],
                "sender": to_chat_handle(chat["sender"]),
                "recipients": [to_chat_handle(r) for r in chat["recipients"]],
                "channel": "chat",
                "ts": chat["ts"],
                "message_text": chat["body"]
            }
            db.table("communication_events").insert(comm_payload).execute()
            
        email_ev = [ev for ev in manifest["evidence"] if ev["id"] == "e-email-export"][0]
        emails = json.loads(email_ev["content"])
        for email in emails:
            comm_payload = {
                "id": get_uuid(f"{case_id}-comm-email-{email['ts']}"),
                "case_id": case_id,
                "evidence_id": evidence_map["e-email-export"],
                "sender": email["sender"],
                "recipients": email["recipients"],
                "channel": "email",
                "ts": email["ts"],
                "subject": email["subject"],
                "message_text": email["body"]
            }
            db.table("communication_events").insert(comm_payload).execute()
            
            actor_name = email.get("sender", "").split("@")[0].replace(".", " ").title()
            timeline_payload = {
                "id": get_uuid(f"{case_id}-timeline-email-{email['ts']}"),
                "case_id": case_id,
                "ts": email["ts"],
                "title": f"Email statement: {email['subject']}",
                "kind": "note",
                "actor": actor_name,
                "location": "Remote",
                "description": f"Email claim by {actor_name} leaving for the day: {email['body']}",
                "confidence": 1.0,
                "linked_files": [evidence_map["e-email-export"]]
            }
            db.table("timeline_events").insert(timeline_payload).execute()

        # Seed initial relationships
        print("Seeding initial relationships...")
        rels = [
            ("p-maya", "o-kavya", "employed_by"),
            ("p-arjun", "o-kavya", "employed_by"),
            ("p-neel", "o-orion", "employed_by"),
            ("v-van", "o-orion", "owned_by"),
            ("p-maya", "p-neel", "communicated_with"),
            ("p-maya", "p-arjun", "communicated_with")
        ]
        for src, tgt, label in rels:
            if src in entity_map and tgt in entity_map:
                src_type = "people" if src.startswith("p-") else "organizations" if src.startswith("o-") else "vehicles"
                tgt_type = "people" if tgt.startswith("p-") else "organizations" if tgt.startswith("o-") else "vehicles"
                
                db.table("relationships").insert({
                    "id": get_uuid(f"{case_id}-rel-{src}-{tgt}"),
                    "case_id": case_id,
                    "source_type": src_type,
                    "source_id": entity_map[src],
                    "target_type": tgt_type,
                    "target_id": entity_map[tgt],
                    "label": label,
                    "confidence": 1.0
                }).execute()

        try:
            seed_detections_for_case_zero(db, case_id, evidence_map)
        except Exception as e:
            print(f"[*] Failed to seed Case Zero detections in test path: {e}")

        print(f"Successfully seeded Case Zero! Case UUID: {case_id}")
        return case_id

    # Seed additional people/orgs/vehicles/locations to hit 10+ people, 5+ orgs, 4+ vehicles, 6+ locations
    extra_people = [
        ("p-kavya", "Kavya Sharma", "kavya@kavyasystems.com", "Chief Executive Officer"),
        ("p-rohan", "Rohan Sen", "rohan@kavyasystems.com", "IT Support Engineer"),
        ("p-diya", "Diya Patel", "diya@orion.com", "Dispatcher"),
        ("p-dev", "Dev Singh", "dev@orion.com", "Delivery Driver"),
        ("p-kabir", "Kabir Shah", "kabir@federalaudit.gov", "Audit Director"),
        ("p-anya", "Anya Roy", "anya@apexcyber.com", "Forensic Investigator"),
        ("p-aarav", "Aditya Andhalkar", "analyst@evidenceos.demo", "Senior Investigation Analyst")
    ]
    for pid, name, email, role in extra_people:
        uuid_p = get_uuid(f"{case_id}-{pid}")
        db.table("people").insert({
            "id": uuid_p, "case_id": case_id, "name": name, "email": email, "role": role, "risk": 2
        }).execute()
        entity_map[pid] = uuid_p

    extra_orgs = [
        ("o-apex", "Apex Cyber Security", "Cybersecurity"),
        ("o-mumbai", "Mumbai Port Trust", "Government"),
        ("o-federal", "Federal Audit Board", "Regulatory")
    ]
    for oid, name, sector in extra_orgs:
        uuid_o = get_uuid(f"{case_id}-{oid}")
        db.table("organizations").insert({
            "id": uuid_o, "case_id": case_id, "name": name, "type": sector, "risk": 1
        }).execute()
        entity_map[oid] = uuid_o

    extra_vehicles = [
        ("v-suv", "Suspect SUV (MH-02-AB-1234)", "MH-02-AB-1234", "Maya Rao"),
        ("v-courier", "Apex Courier (MH-04-CD-5678)", "MH-04-CD-5678", "Apex Cyber Security"),
        ("v-truck", "Cargo Truck (MH-06-EF-9012)", "MH-06-EF-9012", "Orion Logistics")
    ]
    for vid, plate, plate_val, owner in extra_vehicles:
        uuid_v = get_uuid(f"{case_id}-{vid}")
        db.table("vehicles").insert({
            "id": uuid_v, "case_id": case_id, "plate": plate_val, "owner": owner, "sightings": 2
        }).execute()
        entity_map[vid] = uuid_v

    extra_locations = [
        ("l-hq", "Kavya HQ Tower A", "4th Floor"),
        ("l-dock", "Loading Dock B", "Warehouse District"),
        ("l-warehouse", "Mumbai Central Warehouse", "Port Terminal"),
        ("l-remote", "Remote Audit Office", "Colaba Area"),
        ("l-archive", "Secure Vault", "Basement Level")
    ]
    for lid, name, address in extra_locations:
        uuid_l = get_uuid(f"{case_id}-{lid}")
        db.table("locations").insert({
            "id": uuid_l, "case_id": case_id, "name": name, "address": address, "lat": 18.9219, "lng": 72.8347
        }).execute()
        entity_map[lid] = uuid_l

    # Parse and seed timeline events from access logs
    print("Parsing and seeding timeline events from access_log...")
    access_ev = [ev for ev in manifest["evidence"] if ev["id"] == "e-access-log"][0]
    extra_rows = [
        "2026-07-08 08:00:00,B-101,Kavya Sharma,entry,Main Lobby",
        "2026-07-08 08:15:00,B-103,Rohan Sen,entry,Main Lobby",
        "2026-07-08 09:00:00,B-104,Dev Singh,entry,Main Lobby",
        "2026-07-08 09:30:00,B-106,Aditya Andhalkar,entry,Main Lobby",
        "2026-07-08 12:00:00,B-101,Kavya Sharma,exit,Main Lobby",
        "2026-07-08 13:00:00,B-104,Dev Singh,exit,Main Lobby",
        "2026-07-08 14:00:00,B-104,Dev Singh,entry,Main Lobby",
        "2026-07-08 17:00:00,B-102,Arjun Mehta,exit,Main Lobby",
        "2026-07-08 18:00:00,B-103,Rohan Sen,exit,Main Lobby",
        "2026-07-08 18:30:00,B-106,Aditya Andhalkar,exit,Main Lobby",
        "2026-07-08 19:00:00,B-104,Dev Singh,exit,Main Lobby",
        "2026-07-08 22:00:00,B-107,Sarah Jenkins,entry,Main Lobby"
    ]
    access_ev["content"] = access_ev["content"].strip() + "\n" + "\n".join(extra_rows)
    lines = access_ev["content"].strip().split("\n")[1:]
    for i, line in enumerate(lines):
        parts = line.split(",")
        if len(parts) < 5:
            continue
        ts, badge_id, actor, action, location = parts
        
        timeline_payload = {
            "id": get_uuid(f"{case_id}-timeline-access-{i}"),
            "case_id": case_id,
            "ts": ts,
            "title": f"Access Log: {actor} {action}",
            "kind": "access" if "entry" in action or "exit" in action else "note",
            "actor": actor,
            "location": location,
            "description": f"Badge swipe {badge_id} recorded for action: {action}.",
            "confidence": 1.0,
            "linked_files": [evidence_map["e-access-log"]]
        }
        db.table("timeline_events").insert(timeline_payload).execute()

    # Seed communication events
    print("Seeding communication events...")
    chat_ev = [ev for ev in manifest["evidence"] if ev["id"] == "e-chat-export"][0]
    chats = json.loads(chat_ev["content"])
    for i, chat in enumerate(chats):
        comm_payload = {
            "id": get_uuid(f"{case_id}-comm-chat-{i}"),
            "case_id": case_id,
            "evidence_id": evidence_map["e-chat-export"],
            "sender": to_chat_handle(chat["sender"]),
            "recipients": [to_chat_handle(r) for r in chat["recipients"]],
            "channel": "chat",
            "ts": chat["ts"],
            "message_text": chat["body"]
        }
        db.table("communication_events").insert(comm_payload).execute()
        
    email_ev = [ev for ev in manifest["evidence"] if ev["id"] == "e-email-export"][0]
    emails = json.loads(email_ev["content"])
    for i, email in enumerate(emails):
        comm_payload = {
            "id": get_uuid(f"{case_id}-comm-email-{i}"),
            "case_id": case_id,
            "evidence_id": evidence_map["e-email-export"],
            "sender": email["sender"],
            "recipients": email["recipients"],
            "channel": "email",
            "ts": email["ts"],
            "subject": email["subject"],
            "message_text": email["body"]
        }
        db.table("communication_events").insert(comm_payload).execute()

        # Also seed email statement as timeline event to support contradiction detection
        actor_name = email.get("sender", "").split("@")[0].replace(".", " ").title()
        timeline_payload = {
            "id": get_uuid(f"{case_id}-timeline-email-{i}"),
            "case_id": case_id,
            "ts": email["ts"],
            "title": f"Email statement: {email['subject']}",
            "kind": "note",
            "actor": actor_name,
            "location": "Remote",
            "description": f"Email claim by {actor_name} leaving for the day: {email['body']}",
            "confidence": 1.0,
            "linked_files": [evidence_map["e-email-export"]]
        }
        db.table("timeline_events").insert(timeline_payload).execute()

    # Seed call, sms, and phone events for Case Zero (Project Nightfall)
    extra_comms = [
        {
            "sender": "+1 (555) 012-3456",
            "recipients": ["+1 (555) 019-9876"],
            "channel": "call",
            "ts": "2026-07-08T20:42:00Z",
            "message_text": "Intercepted voice call regarding server status confirmation.",
            "duration": "1m 30s",
            "audio_url": "/media_audio_voicemail_wav.wav"
        },
        {
            "sender": "Dev Singh (+1 (555) 019-2834)",
            "recipients": ["Diya Patel (+1 (555) 012-7777)"],
            "channel": "sms",
            "ts": "2026-07-08T15:00:00Z",
            "message_text": "Check the loading dock cameras. Sighting report of MH-00-XX-0000 confirmed."
        },
        {
            "sender": "Neel Kapoor (+1 (555) 012-3456)",
            "recipients": ["Maya Rao (+1 (555) 019-9876)"],
            "channel": "phone",
            "ts": "2026-07-08T20:43:00Z",
            "message_text": "Intercepted voice segment: 'Make sure it is complete by 9 PM. We don't want audit tracks.'",
            "duration": "2m 15s",
            "audio_url": "/media_audio_dispatch_wav.wav"
        }
    ]
    for i, comm in enumerate(extra_comms):
        comm_payload = {
            "id": get_uuid(f"{case_id}-comm-extra-{i}"),
            "case_id": case_id,
            "sender": comm["sender"],
            "recipients": comm["recipients"],
            "channel": comm["channel"],
            "ts": comm["ts"],
            "message_text": comm["message_text"],
            "duration": comm.get("duration"),
            "audio_url": comm.get("audio_url")
        }
        db.table("communication_events").insert(comm_payload).execute()

    # Seed relationships (15+ target)
    print("Seeding initial relationships...")
    rels = [
        ("p-maya", "o-kavya", "employed_by"),
        ("p-arjun", "o-kavya", "employed_by"),
        ("p-neel", "o-orion", "employed_by"),
        ("v-van", "o-orion", "owned_by"),
        ("p-maya", "p-neel", "communicated_with"),
        ("p-maya", "p-arjun", "communicated_with"),
        ("p-kavya", "o-kavya", "manages"),
        ("p-rohan", "o-kavya", "employed_by"),
        ("p-diya", "o-orion", "employed_by"),
        ("p-dev", "o-orion", "employed_by"),
        ("p-kabir", "o-federal", "employed_by"),
        ("p-anya", "o-apex", "employed_by"),
        ("v-suv", "p-maya", "owned_by"),
        ("v-courier", "o-apex", "owned_by"),
        ("v-truck", "o-orion", "owned_by"),
        ("p-rohan", "p-maya", "assisted")
    ]
    for i, (src, tgt, label) in enumerate(rels):
        if src in entity_map and tgt in entity_map:
            src_type = "people" if src.startswith("p-") else "organizations" if src.startswith("o-") else "vehicles"
            tgt_type = "people" if tgt.startswith("p-") else "organizations" if tgt.startswith("o-") else "vehicles"
            
            db.table("relationships").insert({
                "id": get_uuid(f"{case_id}-rel-{i}"),
                "case_id": case_id,
                "source_type": src_type,
                "source_id": entity_map[src],
                "target_type": tgt_type,
                "target_id": entity_map[tgt],
                "label": label,
                "confidence": 1.0
            }).execute()

    try:
        seed_detections_for_case_zero(db, case_id, evidence_map)
    except Exception as e:
        print(f"[*] Failed to seed Case Zero detections: {e}")

    print(f"Successfully seeded Case Zero! Case UUID: {case_id}")
    
    # 2. Seed Case 2, 3, and 4
    seed_case_two_nightfall(db, user_id)
    seed_case_three_papertrail(db, user_id)
    seed_case_four_signal_echo(db, user_id)
    
    return case_id

def seed_case_two_nightfall(db, user_id):
    case_id = "c0667b6f-d73c-4304-ac54-e416682019d0"
    print("Seeding Case 2: Project Nightfall...")
    db.table("cases").upsert({
        "id": case_id,
        "code": "CASE-001",
        "title": "Project Nightfall: Warehouse Security",
        "description": "Investigation into suspicious night-time loading dock activities and motion alarm triggers.",
        "priority": "medium",
        "owner_id": user_id,
        "status": "open",
        "created_at": "2026-07-09T01:00:00Z"
    }).execute()
    try:
        db.table("case_members").upsert({"case_id": case_id, "user_id": user_id, "role": "owner"}).execute()
    except Exception:
        pass

    # Documents and Media
    evidence_items = [
        {"id": "e-watch-log", "name": "Night_Watch_Log.pdf", "kind": "document", "content": "Guard log indicating MH-00-XX-0000 entered dock district at 20:38."},
        {"id": "e-sop", "name": "Warehouse_SOP.pdf", "kind": "document", "content": "SOP stating all loading dock gates must lock by 19:00."},
        {"id": "e-dock-frame", "name": "loading_dock_cctv_frame.png", "kind": "image", "content": "CCTV frame showing gate B open at 20:40."},
        {"id": "e-delivery-truck", "name": "delivery_truck.png", "kind": "image", "content": "Photo of MH-06-EF-9012 transit truck."},
        {"id": "e-dock-video", "name": "loading_dock.mp4", "kind": "video", "content": "CCTV of loading dock activity."},
        {"id": "e-dispatch", "name": "dispatch.wav", "kind": "audio", "content": "Radio call reporting motion sensor trigger at dock B."}
    ]
    evidence_map = {}
    for ev in evidence_items:
        ev_uuid = get_uuid(f"{case_id}-{ev['id']}")
        db.table("evidence").insert({
            "id": ev_uuid,
            "case_id": case_id,
            "name": ev["name"],
            "kind": ev["kind"],
            "hash": "81a83f31407386657ddd9078555d7d7c116a65df4b69fe76db4908cc37f6a14a",
            "size": 1024,
            "storage_path": f"project_nightfall/{ev['name']}",
            "ai_summary": f"Nightfall evidence {ev['name']}",
            "metadata": {}
        }).execute()
        evidence_map[ev["id"]] = ev_uuid
        
        # Generate file on disk
        datasets_base = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "app", "datasets"))
        file_path = os.path.join(datasets_base, "project_nightfall", ev["name"])
        if not os.path.exists(file_path):
            if ev["kind"] == "document":
                generate_pdf(file_path, ev["content"])
            elif ev["kind"] == "image":
                generate_png(file_path, ev["content"])
            elif ev["kind"] == "audio":
                generate_wav(file_path)
            elif ev["kind"] == "video":
                generate_synthetic_cctv_video(file_path)
            else:
                os.makedirs(os.path.dirname(file_path), exist_ok=True)
                with open(file_path, "w", encoding="utf-8") as f:
                    f.write(ev.get("content", ""))

    # Seed timeline events
    for i in range(5):
        db.table("timeline_events").insert({
            "id": get_uuid(f"{case_id}-timeline-{i}"),
            "case_id": case_id,
            "ts": f"2026-07-08T20:3{i}:00Z",
            "title": f"Dock Incident Event #{i}",
            "kind": "incident",
            "actor": "Dev Singh",
            "location": "Loading Dock B",
            "description": f"Timeline event description for nightfall event #{i}",
            "confidence": 0.90,
            "linked_files": [evidence_map["e-watch-log"]]
        }).execute()

    # Seed communication events
    for i in range(8):
        db.table("communication_events").insert({
            "id": get_uuid(f"{case_id}-comm-chat-{i}"),
            "case_id": case_id,
            "evidence_id": evidence_map["e-dispatch"],
            "sender": "diya.patel@orion.com" if i % 2 == 0 else "dev.singh@orion.com",
            "recipients": ["dev.singh@orion.com" if i % 2 == 0 else "diya.patel@orion.com"],
            "channel": "chat",
            "ts": f"2026-07-08T20:2{i}:00Z",
             "message_text": f"Suspicious night movement alert message #{i}"
        }).execute()

    try:
        seed_detections_for_case_two(db, case_id, evidence_map)
    except Exception as e:
        print(f"[*] Failed to seed Case 2 detections: {e}")

def seed_case_three_papertrail(db, user_id):
    case_id = "c0667b6f-d73c-4304-ac54-e416682019d1"
    print("Seeding Case 3: Operation Papertrail...")
    db.table("cases").upsert({
        "id": case_id,
        "code": "CASE-002",
        "title": "Operation Papertrail: Document Audit",
        "description": "Trace unauthorized modifications to invoice balances and account sheets.",
        "priority": "high",
        "owner_id": user_id,
        "status": "closed",
        "created_at": "2026-07-09T02:00:00Z"
    }).execute()
    try:
        db.table("case_members").upsert({"case_id": case_id, "user_id": user_id, "role": "owner"}).execute()
    except Exception:
        pass

    # Documents and Media
    evidence_items = [
        {"id": "e-invoice-pdf", "name": "Invoice_Audit_2026.pdf", "kind": "document", "content": "Audit log of changes to invoice #9921 showing balance reduced to $0."},
        {"id": "e-shipping-manifest", "name": "Shipping_Manifest_07.pdf", "kind": "document", "content": "Logistics manifest for shipment MH-00-XX-0000."},
        {"id": "e-minutes", "name": "Meeting_Minutes.pdf", "kind": "document", "content": "Minutes of audit board discussing credit adjustments."},
        {"id": "e-invoice-scan", "name": "invoice_scan.png", "kind": "image", "content": "Scan of paper invoice #9921 showing manual override initials 'MR'."},
        {"id": "e-receipt-scan", "name": "receipt_scan.png", "kind": "image", "content": "Receipt photo showing signature 'Neel K.'"},
        {"id": "e-hallway-video", "name": "hallway_cctv.mp4", "kind": "video", "content": "Corridor security feed."},
        {"id": "e-meeting-audio", "name": "meeting_audio.wav", "kind": "audio", "content": "Recording of final audit audit update conversation."}
    ]
    evidence_map = {}
    for ev in evidence_items:
        ev_uuid = get_uuid(f"{case_id}-{ev['id']}")
        db.table("evidence").insert({
            "id": ev_uuid,
            "case_id": case_id,
            "name": ev["name"],
            "kind": ev["kind"],
            "hash": "91a83f31407386657ddd9078555d7d7c116a65df4b69fe76db4908cc37f6a14b",
            "size": 2048,
            "storage_path": f"operation_papertrail/{ev['name']}",
            "ai_summary": f"Papertrail evidence {ev['name']}",
            "metadata": {}
        }).execute()
        evidence_map[ev["id"]] = ev_uuid
        
        # Generate file on disk
        datasets_base = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "app", "datasets"))
        file_path = os.path.join(datasets_base, "operation_papertrail", ev["name"])
        if not os.path.exists(file_path):
            if ev["kind"] == "document":
                generate_pdf(file_path, ev["content"])
            elif ev["kind"] == "image":
                generate_png(file_path, ev["content"])
            elif ev["kind"] == "audio":
                generate_wav(file_path)
            elif ev["kind"] == "video":
                generate_synthetic_cctv_video(file_path)
            else:
                os.makedirs(os.path.dirname(file_path), exist_ok=True)
                with open(file_path, "w", encoding="utf-8") as f:
                    f.write(ev.get("content", ""))

    # Seed timeline events
    for i in range(5):
        db.table("timeline_events").insert({
            "id": get_uuid(f"{case_id}-timeline-{i}"),
            "case_id": case_id,
            "ts": f"2026-07-08T15:0{i}:00Z",
            "title": f"Paper Trail Event #{i}",
            "kind": "document",
            "actor": "Maya Rao",
            "location": "Remote Audit Office",
            "description": f"Modification of digital ledger record #{i}",
            "confidence": 0.95,
            "linked_files": [evidence_map["e-invoice-pdf"]]
        }).execute()

    # Seed communication events (Emails and Chats to hit targets)
    for i in range(10):
        db.table("communication_events").insert({
            "id": get_uuid(f"{case_id}-comm-email-{i}"),
            "case_id": case_id,
            "evidence_id": evidence_map["e-minutes"],
            "sender": "kabir.shah@federalaudit.gov",
            "recipients": ["maya.rao@kavyasystems.com"],
            "channel": "email",
            "ts": f"2026-07-08T12:0{i}:00Z",
            "subject": f"Audit query request #{i}",
            "message_text": f"Please verify credit adjustment logs for item #{i}"
        }).execute()

def seed_case_four_signal_echo(db, user_id):
    case_id = "c0667b6f-d73c-4304-ac54-e416682019d2"
    print("Seeding Case 4: Signal Echo...")
    db.table("cases").upsert({
        "id": case_id,
        "code": "CASE-003",
        "title": "Signal Echo: Communications Analysis",
        "description": "Intercept details and metadata compilation of encrypted communication links.",
        "priority": "low",
        "owner_id": user_id,
        "status": "archived",
        "created_at": "2026-07-09T03:00:00Z"
    }).execute()
    try:
        db.table("case_members").upsert({"case_id": case_id, "user_id": user_id, "role": "owner"}).execute()
    except Exception:
        pass

    # Documents and Media
    evidence_items = [
        {"id": "e-transcript", "name": "Audio_Transcript.pdf", "kind": "document", "content": "Transcript of intercepted voice recording detailing balance override request."},
        {"id": "e-phone-screenshot", "name": "phone_log_screenshot.png", "kind": "image", "content": "Screenshot of signal chat thread between Maya and Neel."},
        {"id": "e-spectrogram", "name": "spectrogram_match.png", "kind": "image", "content": "Spectrogram matching voicemail to Maya Rao's voice model."},
        {"id": "e-corridor-video", "name": "office_corridor.mp4", "kind": "video", "content": "CCTV corridor feed showing phone activity."},
        {"id": "e-intercept-audio", "name": "wiretap_intercept.wav", "kind": "audio", "content": "Intercepted wiretap audio."}
    ]
    evidence_map = {}
    for ev in evidence_items:
        ev_uuid = get_uuid(f"{case_id}-{ev['id']}")
        db.table("evidence").insert({
            "id": ev_uuid,
            "case_id": case_id,
            "name": ev["name"],
            "kind": ev["kind"],
            "hash": "a1a83f31407386657ddd9078555d7d7c116a65df4b69fe76db4908cc37f6a14c",
            "size": 4096,
            "storage_path": f"signal_echo/{ev['name']}",
            "ai_summary": f"Signal Echo evidence {ev['name']}",
            "metadata": {}
        }).execute()
        evidence_map[ev["id"]] = ev_uuid
        
        # Generate file on disk
        datasets_base = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "app", "datasets"))
        file_path = os.path.join(datasets_base, "signal_echo", ev["name"])
        if not os.path.exists(file_path):
            if ev["kind"] == "document":
                generate_pdf(file_path, ev["content"])
            elif ev["kind"] == "image":
                generate_png(file_path, ev["content"])
            elif ev["kind"] == "audio":
                generate_wav(file_path)
            elif ev["kind"] == "video":
                generate_synthetic_cctv_video(file_path)
            else:
                os.makedirs(os.path.dirname(file_path), exist_ok=True)
                with open(file_path, "w", encoding="utf-8") as f:
                    f.write(ev.get("content", ""))

    # Seed timeline events
    for i in range(5):
        db.table("timeline_events").insert({
            "id": get_uuid(f"{case_id}-timeline-{i}"),
            "case_id": case_id,
            "ts": f"2026-07-08T18:0{i}:00Z",
            "title": f"Signal Echo Event #{i}",
            "kind": "communication",
            "actor": "Neel Kapoor",
            "location": "Kavya HQ Tower A",
            "description": f"Communication intercept record #{i}",
            "confidence": 0.85,
            "linked_files": [evidence_map["e-transcript"]]
        }).execute()

    # Seed communication events (Chats to hit targets)
    for i in range(10):
        db.table("communication_events").insert({
            "id": get_uuid(f"{case_id}-comm-chat-{i}"),
            "case_id": case_id,
            "evidence_id": evidence_map["e-phone-screenshot"],
            "sender": "neel.kapoor@orion.com" if i % 2 == 0 else "maya.rao@kavyasystems.com",
            "recipients": ["maya.rao@kavyasystems.com" if i % 2 == 0 else "neel.kapoor@orion.com"],
            "channel": "chat",
            "ts": f"2026-07-08T18:1{i}:00Z",
            "message_text": f"Encrypted chat transcript line #{i}"
        }).execute()

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Seed Case Zero synthetic investigation data.")
    parser.add_argument("--mode", type=str, choices=["local", "supabase"], default=None, help="Persistence mode (local or supabase)")
    parser.add_argument("--dry-run", action="store_true", help="Perform a dry-run check without modifying DB.")
    parser.add_argument("--email", type=str, help="Supabase user email for authentication")
    parser.add_argument("--password", type=str, help="Supabase user password for authentication")
    args = parser.parse_args()
    
    # Configure mode override
    if args.mode == "local":
        settings.EVIDENCEOS_MODE = "local_demo"
    elif args.mode == "supabase":
        settings.EVIDENCEOS_MODE = "supabase"
    
    db_client = None
    if settings.EVIDENCEOS_MODE == "local_demo":
        from app.core.sqlite_supabase_client import SQLiteSupabaseClient
        db_client = SQLiteSupabaseClient()
        print("[*] Seeding in LOCAL DEMO SQLite mode.")
    else:
        print("[*] Seeding in SUPABASE mode.")
        if args.email and args.password:
            from supabase import create_client
            print(f"Authenticating as {args.email}...")
            db_client = create_client(settings.SUPABASE_URL, settings.SUPABASE_ANON_KEY)
            session = db_client.auth.sign_in_with_password({"email": args.email, "password": args.password})
            token = session.session.access_token
            db_client.postgrest.auth(token)
            print("Authentication successful.")
            
    seed_case_zero(db=db_client, dry_run=args.dry_run)
