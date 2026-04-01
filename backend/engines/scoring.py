from datetime import datetime, timezone
from typing import List
from models import Finding, Prediction

def calculate_score(findings: list[Finding], predictions: list[Prediction] = None, is_verified: bool = False, osint_data: dict = None) -> float:
    """Calculate risk score 0-100 using real OSINT data and predictions."""
    if predictions is None:
        predictions = []
    if osint_data is None:
        osint_data = {}
        
    score = 0.0

    # Real Risk Scoring rules
    ssl = osint_data.get("ssl", {})
    if ssl.get("valid") is False:
        score += 30
    elif ssl.get("days_left", 365) < 30 and ssl.get("days_left", 365) >= 0:
        score += 10
        
    headers = osint_data.get("headers", {})
    if headers.get("missing_count", 0) > 2:
        score += 20
        
    exposure = osint_data.get("exposure", {})
    if exposure.get("count", 0) > 5:
        score += 25
        
    subdomains = osint_data.get("subdomains", {})
    if subdomains.get("count", 0) > 25:
        score += 15

    score = min(100.0, score)
    
    pred_bonus = sum(p.probability * 5 for p in predictions)
    score = min(100.0, score + pred_bonus)

    # Verification confidence bonus
    if is_verified:
        score = min(100.0, score * 1.1)

    return round(score, 1)

def get_score_label(score: float) -> str:
    if score >= 80:
        return "critical"
    elif score >= 60:
        return "high"
    elif score >= 40:
        return "medium"
    else:
        return "low"

def get_risk_trend(predictions: list[Prediction], findings: list[Finding]) -> str:
    """Classify risk trend based on prediction count, probability, and recency."""
    if not predictions:
        return "stable"
    
    avg_prob = sum(p.probability for p in predictions) / len(predictions)
    high_prob_count = sum(1 for p in predictions if p.probability >= 0.7)
    
    now = datetime.now(timezone.utc)
    recent_count = 0
    for f in findings:
        discovered = f.context.get("discovered_at")
        if discovered:
            try:
                disc_time = datetime.fromisoformat(discovered)
                if (now - disc_time).total_seconds() < 86400:
                    recent_count += 1
            except (ValueError, TypeError):
                pass
    
    if high_prob_count >= 2 and (recent_count > 0 or avg_prob >= 0.7):
        return "increasing"
    elif avg_prob >= 0.5:
        return "stable"
    else:
        return "low"

def get_score_explanation(score: float, label: str, findings: list[Finding], predictions: list[Prediction]) -> str:
    """Generate human-readable explanation of the risk score based on real findings."""
    parts = [f"{label.capitalize()} overall risk score of {score}/100"]
    
    invalid_ssl = any(f.type == "ssl_invalid" for f in findings)
    missing_headers = sum(1 for f in findings if f.type == "missing_headers")
    open_ports = sum(1 for f in findings if f.type == "open_port")
    sub_count = next((int(f.context.get("subdomain_count", 0)) for f in findings if f.type == "subdomain_count"), 0)
    
    if invalid_ssl:
        parts.append("driven by lack of a valid SSL certificate")
    if open_ports > 5:
        parts.append(f"heightened by {open_ports} exposed internet services")
    if missing_headers > 0:
        parts.append("impacted by missing web security headers")
    if sub_count > 25:
        parts.append(f"compounded by a large attack surface ({sub_count} subdomains)")
        
    if predictions:
        top_pred = max(predictions, key=lambda p: p.probability)
        parts.append(f"and predicted {top_pred.threat.lower()} (probability: {top_pred.probability:.0%})")
        
    return ". ".join(parts) + "."

if __name__ == "__main__":
    score = calculate_score([], [], False, {})
    label = get_score_label(score)
    print(f"Base Score: {score}/100 ({label})")
