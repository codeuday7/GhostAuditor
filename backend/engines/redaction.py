from models import ScanResult, Finding, InsightSummary
from engines.logger import pipeline_log

_REDACTED_LABEL = "[REDACTED - VERIFY DOMAIN TO VIEW]"

def redact_unverified_report(scan_result: ScanResult) -> ScanResult:
    """
    Redact sensitive data from a scan result for unverified users.
    Strips values, URLs, context details, fixes, and timelines.
    Preserves: source, type, confidence, risk_score, predictions, insights summary.
    """
    pipeline_log("REDACTION", f"Applying redaction for unverified scan of {scan_result.domain}")
    
    # Deep copy to avoid mutating the DB-saved version
    redacted = scan_result.model_copy(deep=True)
    
    # 1. Redact findings
    redacted_findings = []
    for f in redacted.findings:
        redacted_findings.append(Finding(
            source=f.source,
            type=f.type,
            value=_REDACTED_LABEL,
            raw_url=_REDACTED_LABEL,
            confidence=f.confidence,
            context={
                "severity": f.context.get("severity", "info"),
                "tags": f.context.get("tags", []),
                "confidence_label": f.context.get("confidence_label", ""),
                "redacted": True
            }
        ))
    redacted.findings = redacted_findings
    
    # 2. Empty fixes array
    redacted.fixes = []
    
    # 3. Redact prediction evidence
    for p in redacted.predictions:
        p.evidence = [_REDACTED_LABEL for _ in p.evidence]
    
    # 4. Redact summary — remove verification details
    if redacted.summary:
        redacted.summary = {
            "scan_id": redacted.summary.get("scan_id", ""),
            "domain": redacted.summary.get("domain", ""),
            "total_findings": redacted.summary.get("total_findings", 0),
            "total_predictions": redacted.summary.get("total_predictions", 0),
            "total_fixes": 0,
            "risk_score": redacted.summary.get("risk_score", 0),
            "risk_label": redacted.summary.get("risk_label", ""),
            "risk_trend": redacted.summary.get("risk_trend", ""),
            "top_risk": redacted.summary.get("top_risk", ""),
            "attack_surface_size": redacted.summary.get("attack_surface_size", 0),
            "verified": False
        }
    
    pipeline_log("REDACTION", f"Redacted {len(redacted_findings)} findings, removed fixes and timelines")
    return redacted

def generate_public_summary(scan_result: ScanResult) -> str:
    """Generate a limited public summary for unverified users."""
    insights = scan_result.insights
    score = scan_result.risk_score
    label = scan_result.risk_trend
    
    total = insights.total_findings if insights else len(scan_result.findings)
    critical_count = insights.critical_count if insights else 0
    high_count = insights.high_count if insights else 0
    top_risk = insights.top_risk if insights else "Analysis complete"
    
    lines = [
        f"Security scan completed for {scan_result.domain}.",
        f"Risk Score: {score}/100.",
        f"Total issues detected: {total}.",
    ]
    
    if critical_count > 0:
        lines.append(f"⚠️ {critical_count} critical issue(s) found.")
    if high_count > 0:
        lines.append(f"⚡ {high_count} high-severity issue(s) found.")
    
    lines.append(f"Top risk: {top_risk}.")
    lines.append("Verify domain ownership to access full findings, fix suggestions, and detailed report.")
    
    return " ".join(lines)
