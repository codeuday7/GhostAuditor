import asyncio
from typing import List, Tuple
from datetime import datetime, timezone

from models import Finding
from engines.logger import pipeline_log
from engines.osint_real import real_osint_scan

def map_osint_to_findings(osint_data: dict, domain: str) -> List[Finding]:
    """Map the structured OSINT output back to a list of Finding models for pipeline compatibility."""
    findings = []
    now = datetime.now(timezone.utc).isoformat()
    
    # DNS findings
    dns_data = osint_data.get("dns", {})
    for a_rec in dns_data.get("A", []):
        findings.append(Finding(source="dns", type="dns_a_record", value=a_rec, raw_url=f"dns://{domain}/A", confidence=1.0, context={"severity": "info", "discovered_at": now}))
    for mx_rec in dns_data.get("MX", []):
        findings.append(Finding(source="dns", type="dns_mx_record", value=mx_rec, raw_url=f"dns://{domain}/MX", confidence=1.0, context={"severity": "info", "discovered_at": now}))
        
    # SSL findings
    ssl_data = osint_data.get("ssl", {})
    if not ssl_data.get("valid"):
        findings.append(Finding(source="ssl", type="ssl_invalid", value="Invalid or missing SSL certificate", raw_url=f"https://{domain}", confidence=1.0, context={"severity": "critical", "error": ssl_data.get("error"), "discovered_at": now}))
    else:
        days_left = ssl_data.get("days_left", 365)
        if days_left < 30 and days_left >= 0:
            findings.append(Finding(source="ssl", type="ssl_expiring_soon", value=f"SSL certificate expires in {days_left} days", raw_url=f"https://{domain}", confidence=1.0, context={"severity": "high", "days_left": days_left, "discovered_at": now}))
        
    # Headers findings
    headers_data = osint_data.get("headers", {})
    missing_count = headers_data.get("missing_count", 0)
    if missing_count > 0:
        missing = ", ".join(headers_data.get("missing_headers", []))
        findings.append(Finding(source="http", type="missing_headers", value=f"Missing {missing_count} security headers: {missing}", raw_url=f"https://{domain}", confidence=1.0, context={"severity": "medium", "missing_count": missing_count, "missing_headers": headers_data.get("missing_headers", []), "discovered_at": now}))

    # Subdomains findings
    sub_data = osint_data.get("subdomains", {})
    sub_count = sub_data.get("count", 0)
    if sub_count > 0:
        # Create a single finding for bulk count to avoid spamming the finding list
        findings.append(Finding(source="securitytrails", type="subdomain_count", value=f"{sub_count} subdomains discovered", raw_url=f"https://securitytrails.com/domain/{domain}", confidence=1.0, context={"severity": "low", "subdomain_count": sub_count, "discovered_at": now}))
        
        # Add max 10 individual subdomain findings for visibility
        for sub in sub_data.get("subdomains", [])[:10]:
            findings.append(Finding(source="securitytrails", type="subdomain", value=sub, raw_url=f"https://{sub}", confidence=0.8, context={"severity": "info", "discovered_at": now}))
            
    # Exposure (Shodan) findings
    exposure = osint_data.get("exposure", {})
    if exposure.get("count", 0) > 0:
        for port in exposure.get("open_ports", []):
            findings.append(Finding(source="shodan", type="open_port", value=f"Open Port {port}", raw_url=f"https://shodan.io/host/{domain}", confidence=0.9, context={"severity": "high", "port": port, "discovered_at": now}))
            
        for service in exposure.get("services", []):
            findings.append(Finding(source="shodan", type="exposed_service", value=f"Exposed: {service}", raw_url=f"https://shodan.io/host/{domain}", confidence=0.9, context={"severity": "medium", "service": service, "discovered_at": now}))

    # Always ensure at least one finding if nothing was found
    if not findings:
        findings.append(Finding(source="system", type="info", value="No structural OSINT findings discovered.", raw_url=domain, confidence=1.0, context={"severity": "info", "discovered_at": now}))

    return findings

async def run_all_agents(domain: str) -> Tuple[dict, List[Finding]]:
    """Fetch real OSINT data and return both the raw dict and the mapping for pipeline compatibility."""
    pipeline_log("ORCHESTRATOR", f"Initiating real OSINT integration for {domain}")
    
    osint_data = await real_osint_scan(domain)
    findings = map_osint_to_findings(osint_data, domain)
    
    pipeline_log("ORCHESTRATOR", f"Mapped real OSINT data to {len(findings)} legacy findings")
    return osint_data, findings

if __name__ == "__main__":
    data, f = asyncio.run(run_all_agents("demo.com"))
    print(f"Findings: {len(f)}")
