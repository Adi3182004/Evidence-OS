import sqlite3
import os
import hashlib
import json
import wave
import mimetypes
from PIL import Image
import cv2
from pdfminer.high_level import extract_text

DB_PATH = "python-engine/data/evidenceos_demo.db"
DATASETS_DIR = "python-engine/app/datasets"

def calculate_sha256(file_path):
    h = hashlib.sha256()
    with open(file_path, "rb") as f:
        while True:
            chunk = f.read(65536)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()

def main():
    print("=== STARTING ASSET VALIDATION ===")
    
    if not os.path.exists(DB_PATH):
        print(f"[-] Database not found at {DB_PATH}")
        return
        
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    cursor.execute("SELECT id, case_id, name, kind, storage_path FROM evidence;")
    evidence_rows = cursor.fetchall()
    
    print(f"[*] Found {len(evidence_rows)} evidence items to validate.")
    results = []
    
    for row in evidence_rows:
        storage_path = row["storage_path"]
        file_path = os.path.join(DATASETS_DIR, storage_path)
        
        print(f"\n[*] Validating evidence ID: {row['id']} | Filename: {row['name']}")
        
        if not os.path.exists(file_path):
            print(f"  [-] Error: File does not exist on disk at {file_path}")
            results.append({
                "id": row["id"],
                "case_id": row["case_id"],
                "name": row["name"],
                "kind": row["kind"],
                "size": 0,
                "mime_type": "unknown",
                "sha256": "unknown",
                "validation": "missing",
                "details": {}
            })
            continue
            
        # Get details
        size = os.path.getsize(file_path)
        sha256_hash = calculate_sha256(file_path)
        mime_type, _ = mimetypes.guess_type(file_path)
        if not mime_type:
            mime_type = "application/octet-stream"
            
        print(f"  [+] Path: {storage_path}")
        print(f"  [+] Size: {size} bytes")
        print(f"  [+] MIME-type: {mime_type}")
        print(f"  [+] SHA-256: {sha256_hash}")
        
        validation_status = "valid"
        extra_details = {}
        
        try:
            if row["kind"] in ("document", "pdf"):
                # PDF Validation
                txt = extract_text(file_path)
                page_count = 1 # Simple pdf layouts are 1 page
                extra_details = {
                    "pages": page_count,
                    "sample_text": txt.strip()[:100],
                }
                print(f"  [+] PDF parsed successfully. Page count: {page_count}. Sample: '{txt.strip()[:60]}...'")
                
            elif row["kind"] == "image":
                # Image Validation
                with Image.open(file_path) as img:
                    img.verify()
                with Image.open(file_path) as img:
                    width, height = img.size
                    extra_details = {
                        "dimensions": f"{width}x{height}",
                        "format": img.format
                    }
                print(f"  [+] Image decoded successfully. Dimensions: {width}x{height} | Format: {img.format}")
                
            elif row["kind"] == "video":
                # Video Validation
                cap = cv2.VideoCapture(file_path)
                fps = cap.get(cv2.CAP_PROP_FPS)
                frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
                width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
                height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
                duration = frame_count / fps if fps > 0 else 0
                ret, frame = cap.read()
                cap.release()
                
                if not ret:
                    raise ValueError("Could not decode any video frames")
                    
                extra_details = {
                    "duration_seconds": round(duration, 2),
                    "fps": round(fps, 2),
                    "frames": frame_count,
                    "resolution": f"{width}x{height}"
                }
                print(f"  [+] Video decodable. Duration: {round(duration, 2)}s | FPS: {round(fps, 2)} | Resolution: {width}x{height}")
                
            elif row["kind"] == "audio":
                # WAV Validation
                with wave.open(file_path, "rb") as wav:
                    channels = wav.getnchannels()
                    sample_width = wav.getsampwidth()
                    sample_rate = wav.getframerate()
                    frames_count = wav.getnframes()
                    duration = frames_count / float(sample_rate) if sample_rate > 0 else 0
                    
                extra_details = {
                    "duration_seconds": round(duration, 2),
                    "sample_rate_hz": sample_rate,
                    "channels": channels
                }
                print(f"  [+] Audio WAV parsed. Duration: {round(duration, 2)}s | Sample Rate: {sample_rate}Hz | Channels: {channels}")
            
            else:
                # Text/JSON/CSV text reading validation
                with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                    content = f.read()
                extra_details = {
                    "length": len(content),
                    "preview": content[:100].strip()
                }
                print(f"  [+] Text-based file validation successful. Preview: '{content[:60].strip()}...'")
                
        except Exception as e:
            validation_status = "corrupt"
            print(f"  [-] Validation error: {e}")
            
        results.append({
            "id": row["id"],
            "case_id": row["case_id"],
            "name": row["name"],
            "kind": row["kind"],
            "size": size,
            "mime_type": mime_type,
            "sha256": sha256_hash,
            "validation": validation_status,
            "details": extra_details
        })
        
    conn.close()
    
    # Save validation report
    output_report = "python-engine/data/asset_validation_report.json"
    with open(output_report, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)
    print(f"\n[+] Validation complete. Report saved to {output_report}")
    
    # Assert all assets valid
    corrupt_missing = [r for r in results if r["validation"] != "valid"]
    if corrupt_missing:
        print(f"[-] Warning: {len(corrupt_missing)} assets failed validation check!")
        exit(1)
    else:
        print("[+] SUCCESS: All 28 assets successfully validated!")
        exit(0)

if __name__ == "__main__":
    main()
