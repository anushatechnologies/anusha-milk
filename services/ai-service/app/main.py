from typing import Any
from fastapi import Depends, FastAPI
from pydantic import BaseModel

from app.security import verify_service_secret
from app.services.assistant import build_assistant_response
from app.services.forecasting import forecast_product_demand, generate_production_plan
from app.services.anomalies import detect_operational_anomalies
from app.services.ocr import parse_document_text

app = FastAPI(
    title="DairyFlow AI Intelligence Service",
    version="1.0.0",
    description="Permission-aware Dairy Assistant, Demand Forecasting, Anomaly Detection, and OCR service.",
)


class AssistantChatRequest(BaseModel):
    question: str
    can_query_financials: bool = False
    plant_snapshot: dict[str, Any] = {}


class ForecastRequest(BaseModel):
    historical_daily_units: list[int]
    day_of_week_multiplier: float = 1.0


class ProductionPlanRequest(BaseModel):
    available_milk_l: float
    pending_orders_units: dict[str, int] = {}
    forecast_units: dict[str, int] = {}


class AnomalyScanRequest(BaseModel):
    wastage_pct: float = 0.0
    yield_pct: float = 100.0
    max_tank_temp_c: float = 4.0


class OcrParseRequest(BaseModel):
    raw_text: str
    document_type: str = "SUPPLIER_INVOICE"


@app.get("/health")
def health():
    return {"service": "dairyflow-ai-service", "status": "healthy"}


@app.post("/v1/assistant/chat", dependencies=[Depends(verify_service_secret)])
def assistant_chat(req: AssistantChatRequest):
    return build_assistant_response(req.question, req.can_query_financials, req.plant_snapshot)


@app.post("/v1/forecasts/generate", dependencies=[Depends(verify_service_secret)])
def generate_forecast(req: ForecastRequest):
    return forecast_product_demand(req.historical_daily_units, req.day_of_week_multiplier)


@app.post("/v1/production-plans/generate", dependencies=[Depends(verify_service_secret)])
def generate_plan(req: ProductionPlanRequest):
    return generate_production_plan(req.available_milk_l, req.pending_orders_units, req.forecast_units)


@app.post("/v1/anomalies/scan", dependencies=[Depends(verify_service_secret)])
def scan_anomalies(req: AnomalyScanRequest):
    return {"anomalies": detect_operational_anomalies(req.model_dump())}


@app.post("/v1/ocr/parse", dependencies=[Depends(verify_service_secret)])
def ocr_parse(req: OcrParseRequest):
    return parse_document_text(req.raw_text, req.document_type)
