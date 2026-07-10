"""
EVIDENCE OS — Video processing service
Uses OpenCV to decode frames, extract metadata, sample keyframes,
and detect scene changes.
"""
import os
import tempfile
import base64
from typing import Dict, List, Any, Optional
import cv2
from app.services.video.object_detection import ObjectDetectionProvider

class VideoProcessor:
    """Core video decoding, metadata parsing, and scene detection service with OpenCV motion intelligence."""

    @staticmethod
    def process_video_file(
        filepath: str,
        sample_interval: float = 1.0,  # in seconds
        threshold: float = 0.3,
    ) -> Dict[str, Any]:
        """
        Process a video file to extract metadata, keyframes, motion intelligence, and scene changes.
        """
        if not os.path.exists(filepath):
            raise FileNotFoundError(f"Video file not found at: {filepath}")

        cap = cv2.VideoCapture(filepath)
        if not cap.isOpened():
            raise RuntimeError("Failed to open video file. Corrupted or unsupported format.")

        # Initialize object detection provider
        detector = ObjectDetectionProvider()

        # 1. Extract metadata
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        fps = float(cap.get(cv2.CAP_PROP_FPS))
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        
        if fps <= 0:
            fps = 25.0  # fallback
            
        duration = float(frame_count) / fps if frame_count > 0 else 0.0

        # Initialize background subtractor for motion detection
        bg_subtractor = cv2.createBackgroundSubtractorMOG2(history=50, varThreshold=16, detectShadows=False)

        # 2. Sample frames and compute scene changes and motion scores
        keyframes = []
        prev_hist = None
        
        sample_frame_step = int(fps * sample_interval)
        if sample_frame_step <= 0:
            sample_frame_step = 1

        frame_idx = 0
        while True:
            ret, frame = cap.read()
            if not ret:
                break

            # Apply background subtractor on every frame to train it correctly
            fg_mask = bg_subtractor.apply(frame)

            if frame_idx % sample_frame_step == 0:
                timestamp = float(frame_idx) / fps
                
                # Check for scene change using color histogram difference
                # Convert to HSV to be less sensitive to minor lighting changes
                hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
                hist = cv2.calcHist([hsv], [0, 1], None, [50, 60], [0, 180, 0, 256])
                cv2.normalize(hist, hist, 0, 1, cv2.NORM_MINMAX)
                
                is_scene_change = False
                diff = 0.0
                if prev_hist is not None:
                    # Compare histogram using Correlation
                    score = cv2.compareHist(prev_hist, hist, cv2.HISTCMP_CORREL)
                    diff = float(1.0 - score)
                    if diff > threshold:
                        is_scene_change = True

                prev_hist = hist

                # Calculate motion metrics
                motion_pixels = cv2.countNonZero(fg_mask)
                total_pixels = fg_mask.shape[0] * fg_mask.shape[1]
                motion_score = float(motion_pixels) / total_pixels

                # Get bounding region of motion
                motion_box = None
                contours, _ = cv2.findContours(fg_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
                if contours:
                    largest = max(contours, key=cv2.contourArea)
                    if cv2.contourArea(largest) > 50:
                        x, y, w, h = cv2.boundingRect(largest)
                        motion_box = {
                            "x": round(float(x) / width, 3),
                            "y": round(float(y) / height, 3),
                            "w": round(float(w) / width, 3),
                            "h": round(float(h) / height, 3)
                        }

                # Run object detection if detector is available
                detections = []
                if detector.available:
                    detections = detector.detect_in_frame(frame)

                # Resize frame to create a tiny thumbnail for the frontend
                thumbnail_height = 90
                thumbnail_width = int((thumbnail_height / height) * width) if height > 0 else 160
                thumbnail = cv2.resize(frame, (thumbnail_width, thumbnail_height))
                
                # Encode to base64 JPEG
                _, buffer = cv2.imencode(".jpg", thumbnail, [int(cv2.IMWRITE_JPEG_QUALITY), 60])
                base64_thumbnail = base64.b64encode(buffer).decode("utf-8")

                keyframes.append({
                    "frame_index": frame_idx,
                    "timestamp": round(timestamp, 2),
                    "is_scene_change": is_scene_change,
                    "difference_score": round(diff, 4),
                    "motion_score": round(motion_score, 4),
                    "motion_bounding_box": motion_box,
                    "thumbnail_base64": f"data:image/jpeg;base64,{base64_thumbnail}",
                    "detections": detections
                })

            frame_idx += 1

        cap.release()

        # Count total scene changes
        scene_changes = [kf for kf in keyframes if kf["is_scene_change"]]

        # 3. Aggregate motion events into activity windows
        activity_windows = []
        active_window = None
        motion_threshold = 0.005 # 0.5% pixels changing
        
        for kf in keyframes:
            ts = kf["timestamp"]
            score = kf.get("motion_score", 0.0)
            
            if score > motion_threshold:
                if active_window is None:
                    active_window = {
                        "start": ts,
                        "end": ts,
                        "duration": 0.0,
                        "peak_motion_score": score
                    }
                else:
                    active_window["end"] = ts
                    active_window["peak_motion_score"] = max(active_window["peak_motion_score"], score)
            else:
                if active_window is not None:
                    active_window["duration"] = round(active_window["end"] - active_window["start"], 2)
                    activity_windows.append(active_window)
                    active_window = None
                    
        if active_window is not None:
            active_window["duration"] = round(active_window["end"] - active_window["start"], 2)
            activity_windows.append(active_window)

        return {
            "metadata": {
                "width": width,
                "height": height,
                "fps": round(fps, 2),
                "frame_count": frame_count,
                "duration_seconds": round(duration, 2),
            },
            "sample_interval_seconds": sample_interval,
            "keyframe_count": len(keyframes),
            "scene_change_count": len(scene_changes),
            "detector_available": detector.available,
            "activity_windows": activity_windows,
            "keyframes": keyframes,
        }
