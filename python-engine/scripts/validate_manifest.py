import os
import json
import hashlib
from datetime import datetime

def validate_manifest_file(file_path):
    print(f"[*] Validating manifest at {file_path}")
    if not os.path.exists(file_path):
        return False, ["Manifest file does not exist."]
    
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception as e:
        return False, [f"Invalid JSON format: {str(e)}"]

    errors = []
    
    # 1. Check basic structure
    for key in ["case", "entities", "evidence"]:
        if key not in data:
            errors.append(f"Missing root key: '{key}'")
    if errors:
        return False, errors
        
    case = data["case"]
    entities = data["entities"]
    evidence = data["evidence"]
    
    # 2. Check duplicate IDs
    seen_ids = set()
    for ent in entities:
        ent_id = ent.get("id")
        if not ent_id:
            errors.append(f"Entity is missing 'id': {ent}")
        elif ent_id in seen_ids:
            errors.append(f"Duplicate entity ID found: '{ent_id}'")
        else:
            seen_ids.add(ent_id)
            
    for ev in evidence:
        ev_id = ev.get("id")
        if not ev_id:
            errors.append(f"Evidence is missing 'id': {ev}")
        elif ev_id in seen_ids:
            errors.append(f"Duplicate ID (evidence/entity conflict) found: '{ev_id}'")
        else:
            seen_ids.add(ev_id)
            
    # 3. Validate evidence types and SHA-256 checksums (non-video)
    valid_kinds = ["spreadsheet", "email", "pdf", "video", "audio", "document"]
    for ev in evidence:
        name = ev.get("name", "unknown")
        kind = ev.get("kind")
        declared_hash = ev.get("hash")
        content = ev.get("content", "")
        
        if kind not in valid_kinds:
            errors.append(f"Evidence '{name}' has invalid kind: '{kind}'")
            
        if kind != "video":
            computed_hash = hashlib.sha256(content.encode("utf-8")).hexdigest()
            if declared_hash and computed_hash != declared_hash:
                errors.append(f"Checksum mismatch for '{name}'. Declared: {declared_hash}, Computed: {computed_hash}")
                
        # 4. Check timestamp formatting inside evidence contents
        if name == "access_log.csv":
            lines = content.strip().split("\n")
            if len(lines) > 1:
                header = lines[0].split(",")
                for row in lines[1:]:
                    cols = row.split(",")
                    if len(cols) > 0:
                        ts_str = cols[0]
                        try:
                            datetime.strptime(ts_str, "%Y-%m-%d %H:%M:%S")
                        except ValueError:
                            errors.append(f"Access log timestamp '{ts_str}' has invalid format. Expected YYYY-MM-DD HH:MM:SS")
                            
        elif name == "emails_export.json" or name == "chats_export.json":
            try:
                records = json.loads(content)
                for rec in records:
                    ts_str = rec.get("ts")
                    if ts_str:
                        try:
                            # Support ISO formats like Z or +00:00
                            if ts_str.endswith("Z"):
                                ts_str = ts_str[:-1] + "+00:00"
                            datetime.fromisoformat(ts_str)
                        except ValueError:
                            errors.append(f"JSON record timestamp '{ts_str}' has invalid ISO format")
            except Exception as e:
                errors.append(f"Failed to parse inner JSON content for '{name}': {str(e)}")

    if errors:
        return False, errors
    return True, []

if __name__ == "__main__":
    manifest_file = os.path.join(os.path.dirname(__file__), "..", "app", "datasets", "case_zero", "manifest.json")
    success, errs = validate_manifest_file(manifest_file)
    if success:
        print("[+] Manifest is 100% VALID!")
        exit(0)
    else:
        print("[-] Manifest validation FAILED with errors:")
        for err in errs:
            print(f"  - {err}")
        exit(1)
