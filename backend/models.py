from datetime import datetime
from pydantic import BaseModel, Field

class ScanRequest(BaseModel):
    domain: str

class Finding(BaseModel):
    source: str
    type: str
    value: str
    raw_url: str
    confidence: float
    context: dict

class Prediction(BaseModel):
    threat: str
    probability: float
    evidence: list[str]
    confidence: float

class FixSuggestion(BaseModel):
    finding_type: str
    severity: str
    title: str
    description: str
    priority: int  # 1 (highest) to 5 (lowest)

class InsightSummary(BaseModel):
    total_findings: int = 0
    critical_count: int = 0
    high_count: int = 0
    medium_count: int = 0
    low_count: int = 0
    top_risk: str = "No significant risks detected"
    risk_distribution: dict = {}
    affected_assets: dict = {}
    attack_surface_size: int = 0

class AttackSurface(BaseModel):
    subdomains: int = 0
    buckets: int = 0
    repositories: int = 0
    exposure_density: float = 0.0

class ScanResult(BaseModel):
    scan_id: str
    domain: str
    findings: list[Finding]
    predictions: list[Prediction]
    fixes: list[FixSuggestion] = []
    insights: InsightSummary | None = None
    attack_surface: AttackSurface | None = None
    risk_score: float
    risk_trend: str = "stable"
    score_explanation: str = ""
    report: str
    summary: dict = {}
    details: dict = {}
    verification: dict = {}  # DNS/HTTP/MX check results from engines/verification.py
    created_at: datetime

class ScanListItem(BaseModel):
    scan_id: str
    domain: str
    risk_score: float
    risk_trend: str
    risk_label: str = ""
    top_risk: str = ""
    total_findings: int = 0
    created_at: datetime
