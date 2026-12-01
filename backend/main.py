"""
RESQVERSE AI — Optional Python FastAPI + YOLOv8 + OpenCV Processing Worker
-------------------------------------------------------------------------
This reference microservice demonstrates the modular Python backend architecture
when deployed alongside an external GPU worker with Ultralytics YOLO and OpenCV.
The live AI Studio hosted web applet executes multimodal inference via the
Express + Gemini Vision API server (`server.ts`).
"""

from fastapi import FastAPI, UploadFile, File
from pydantic import BaseModel
import numpy as np
import cv2

app = FastAPI(title="RESQVERSE AI Vision & Georeferencing Worker", version="1.0.0")


class GeoreferenceRequest(BaseModel):
    lat: float
    lon: float
    altitude_m: float
    focal_length_mm: float
    heading_deg: float
    image_x_px: int
    image_y_px: int
    image_width: int
    image_height: int


@app.post("/api/upload")
async def upload_imagery(file: UploadFile = File(...)):
    raw_bytes = await file.read()
    np_arr = np.frombuffer(raw_bytes, np.uint8)
    img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    if img is None:
        return {"error": "Unable to decode uploaded image via OpenCV."}
    height, width = img.shape[:2]
    return {"filename": file.filename, "width": width, "height": height, "status": "preprocessed"}


@app.post("/api/detect-objects")
async def detect_objects(file: UploadFile = File(...)):
    """Run YOLOv8 inference for person, vehicle, and building classes."""
    # Example integration with ultralytics.YOLO("yolov8m.pt"):
    # model = YOLO("yolov8m.pt")
    # results = model(img)
    return {
        "model": "yolov8m-disaster-reference",
        "note": "Attach trained disaster weights (.pt) when running Python GPU worker.",
    }


@app.post("/api/georeference")
async def georeference_detection(req: GeoreferenceRequest):
    """Estimate target geographic coordinates using pinhole camera projection."""
    gsd_m_per_px = (req.altitude_m * 0.036) / (req.focal_length_mm * max(1, req.image_width))
    dx_m = (req.image_x_px - req.image_width / 2) * gsd_m_per_px
    dy_m = (req.image_height / 2 - req.image_y_px) * gsd_m_per_px
    lat_est = req.lat + (dy_m / 111320.0)
    lon_est = req.lon + (dx_m / (111320.0 * np.cos(np.radians(req.lat))))
    return {"estimated_lat": round(float(lat_est), 6), "estimated_lon": round(float(lon_est), 6)}
