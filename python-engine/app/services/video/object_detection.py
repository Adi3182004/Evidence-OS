import os
from typing import List, Dict, Any
from app.core.config import settings

class ObjectDetectionProvider:
    def __init__(self):
        self.available = False
        self.model = None
        
        if settings.ENABLE_YOLO_VISION:
            try:
                from ultralytics import YOLO
                # Load a lightweight nano model (will download yolov8n.pt if not locally cached)
                self.model = YOLO("yolov8n.pt")
                self.available = True
                print("YOLO Object Detection model successfully loaded.")
            except ImportError:
                print("Warning: 'ultralytics' module not installed. YOLO object detection disabled.")
            except Exception as e:
                print(f"Warning: Failed to load YOLO model: {e}")

    def detect_in_frame(self, frame) -> List[Dict[str, Any]]:
        """
        Detects objects in an image frame.
        Returns a list of dictionaries containing: 'class_name', 'confidence', and 'box'.
        """
        if not self.available or self.model is None:
            return []
        
        try:
            results = self.model(frame, verbose=False)
            detections = []
            if results and len(results) > 0:
                boxes = results[0].boxes
                for box in boxes:
                    cls_id = int(box.cls[0])
                    cls_name = self.model.names[cls_id]
                    conf = float(box.conf[0])
                    xyxy = box.xyxy[0].tolist()
                    
                    if conf >= 0.25:
                        detections.append({
                            "class_name": cls_name,
                            "confidence": round(conf, 2),
                            "box": [round(val, 1) for val in xyxy]
                        })
                return detections
        except Exception as e:
            print(f"Error during YOLO frame detection: {e}")
            return []
        return []
