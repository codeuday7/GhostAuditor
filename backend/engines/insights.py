from models import Finding, InsightSummary, AttackSurface

def generate_insights(findings: list[Finding]) -> InsightSummary:
    """Generate structured insight summary from enriched findings."""
    total = len(findings)
    critical = sum(1 for f in findings if f.context.get("severity") == "critical")
    high = sum(1 for f in findings if f.context.get("severity") == "high")
    medium = sum(1 for f in findings if f.context.get("severity") == "medium")
    low = sum(1 for f in findings if f.context.get("severity") == "low")
    
    # Risk distribution (percentages)
    risk_distribution = {}
    if total > 0:
        risk_distribution = {
            "critical": round((critical / total) * 100),
            "high": round((high / total) * 100),
            "medium": round((medium / total) * 100),
            "low": round((low / total) * 100)
        }
    
    # Top risk statement
    top_risk = _determine_top_risk(findings, critical, high)
    
    # Affected assets
    affected = _collect_affected_assets(findings)
    
    # Attack surface size calculation
    attack_surface_size = build_attack_surface(findings).subdomains
    
    return InsightSummary(
        total_findings=total,
        critical_count=critical,
        high_count=high,
        medium_count=medium,
        low_count=low,
        top_risk=top_risk,
        risk_distribution=risk_distribution,
        affected_assets=affected,
        attack_surface_size=attack_surface_size
    )

def build_attack_surface(findings: list[Finding]) -> AttackSurface:
    """Build attack surface intelligence from findings."""
    sub_count_finding = next((f for f in findings if f.type == "subdomain_count"), None)
    subdomains = int(sub_count_finding.context.get("subdomain_count", 0)) if sub_count_finding else 0
    
    buckets = 0  # To be added later if S3 real OSINT is integrated
    repositories = 0 # To be added later if Github real OSINT is integrated
    
    total_assets = subdomains + buckets + repositories
    exposure_density = round(len(findings) / max(total_assets, 1), 1)
    
    return AttackSurface(
        subdomains=subdomains,
        buckets=buckets,
        repositories=repositories,
        exposure_density=exposure_density
    )

def _determine_top_risk(findings: list[Finding], critical: int, high: int) -> str:
    """Determine the most significant risk statement."""
    invalid_ssl = any(f.type == "ssl_invalid" for f in findings)
    ssl_expiring = any(f.type == "ssl_expiring_soon" for f in findings)
    missing_headers = any(f.type == "missing_headers" for f in findings)
    open_port = any(f.type == "open_port" for f in findings)
    sub_count = next((int(f.context.get("subdomain_count", 0)) for f in findings if f.type == "subdomain_count"), 0)
    
    if invalid_ssl:
        return "Critical SSL failure — Immediate remediation required to secure communications"
    elif open_port:
        return f"Exposed internet services detected ({sum(1 for f in findings if f.type == 'open_port')} ports open) — requires firewall review"
    elif ssl_expiring:
        return "SSL certificate expires soon — renewal required to prevent outage"
    elif missing_headers:
        return "Missing web security headers (e.g., Content-Security-Policy) increases attack risk"
    elif sub_count > 25:
        return f"Large attack surface — {sub_count} subdomains increase exposure"
    elif critical > 0:
        return f"Critical vulnerability exposure detected ({critical} critical findings)"
    elif high > 0:
        return f"High-severity security issues detected ({high} findings)"
    else:
        return "No significant structural risks detected via OSINT"

def _collect_affected_assets(findings: list[Finding]) -> dict:
    """Collect unique affected assets by category."""
    domains = set()
    subdomains = set()
    buckets = set()
    repositories = set()
    
    for f in findings:
        if f.type == "subdomain":
            subdomains.add(f.value)
        elif f.source == "dns":
            domains.add(f.raw_url.split('/')[2])

    return {
        "domains": list(domains)[:10],
        "subdomains": list(subdomains)[:20],
        "buckets": list(buckets),
        "repositories": list(repositories)
    }

if __name__ == "__main__":
    from models import Finding
    
    test_findings = [
        Finding(source="ssl", type="ssl_invalid", value="Invalid SSL", raw_url="", confidence=1.0, context={"severity": "critical"}),
        Finding(source="securitytrails", type="subdomain", value="api.demo.com", raw_url="", confidence=1.0, context={"severity": "info"}),
    ]
    
    ins = generate_insights(test_findings)
    print(ins.model_dump())
