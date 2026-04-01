import os
import httpx
from models import Finding, Prediction, InsightSummary, AttackSurface, FixSuggestion
from config import settings
from engines.masking import mask_value

async def generate_report(
    domain: str,
    findings: list[Finding],
    predictions: list[Prediction],
    score: float,
    score_label: str,
    insights: InsightSummary = None,
    fixes: list[FixSuggestion] = None,
    attack_surface: AttackSurface = None
) -> str:
    # 1. Load API Key
    api_key = settings.openrouter_api_key or os.environ.get("OPENROUTER_API_KEY")
    if not api_key:
        return f"Report generation unavailable. Manual review of {len(findings)} findings recommended."

    # 2. Build Prompts
    system_prompt = """You are a cybersecurity analyst writing a professional security report.
Write in clear business language. Be factual, not alarmist.
Structure your report EXACTLY with these sections:
# Summary
(2-3 sentences)
# Top Risks
(bullet points, most critical first)
# Recommended Actions
(prioritized, actionable)

IMPORTANT RULES:
- Summarize REAL findings only. DO NOT hallucinate vulnerabilities or exaggerate claims.
- Reference at least 2 specific findings (use masked values for sensitive data)
- Mention the source of each finding (DNS, Shodan, SecurityTrails, HTTP)
- If recent exposures exist, mention the timeline urgency
- Include specific fix suggestions when available
- Explain the risk score using both detected findings AND predicted threats
Keep total length under 600 words."""

    # Build findings string with masked values
    findings_lines = []
    for f in findings[:15]:
        masked = mask_value(f.value[:80], f.type)
        severity = f.context.get('severity', 'info').upper()
        findings_lines.append(f"- [{severity}] {f.type}: {masked} (source: {f.source}, confidence: {f.confidence:.0%})")
    findings_str = chr(10).join(findings_lines)
    
    predictions_str = chr(10).join(
        f"- {p.threat} (probability: {p.probability:.0%})" 
        for p in predictions
    )
    
    # Build insights section
    insights_str = ""
    if insights:
        insights_str = f"""
Insight Summary:
- Top Risk: {insights.top_risk}
- Attack Surface Size: {insights.attack_surface_size} exposed assets
- Risk Distribution: Critical {insights.risk_distribution.get('critical', 0)}% | High {insights.risk_distribution.get('high', 0)}% | Medium {insights.risk_distribution.get('medium', 0)}% | Low {insights.risk_distribution.get('low', 0)}%
"""

    # Build attack surface section
    attack_str = ""
    if attack_surface:
        attack_str = f"""
Attack Surface:
- Subdomains: {attack_surface.subdomains}
- S3 Buckets: {attack_surface.buckets}
- Repositories: {attack_surface.repositories}
- Exposure Density: {attack_surface.exposure_density} findings/asset
"""
    
    # Build fixes section
    fixes_str = ""
    if fixes:
        fix_lines = [f"- [P{fix.priority}] {fix.title}" for fix in fixes[:5]]
        fixes_str = f"""
Recommended Fixes:
{chr(10).join(fix_lines)}
"""
    
    user_prompt = f"""
Domain: {domain}
Overall Risk Score: {score}/100 ({score_label})

Findings ({len(findings)} total):
{findings_str}

Predicted Threats:
{predictions_str}
{insights_str}{attack_str}{fixes_str}
Generate a professional security report for this domain.
"""

    # 3. Call OpenRouter API via HTTPX
    try:
        url = "https://openrouter.ai/api/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:8000",
            "X-Title": "GhostAuditor"
        }
        
        payload = {
            "model": "google/gemini-2.0-flash-001",
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            "max_tokens": 1000
        }
        
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(url, headers=headers, json=payload)
            response.raise_for_status()
            data = response.json()
            return data["choices"][0]["message"]["content"]
            
    except Exception as e:
        print(f"OpenRouter API Error: {e}")
        if isinstance(e, httpx.HTTPStatusError):
            print(f"Response body: {e.response.text}")
        return f"Report generation unavailable. Manual review of {len(findings)} findings recommended."

if __name__ == "__main__":
    import asyncio
    
    f1 = Finding(source="github", type="aws_access_key", value="AKIAIOSFODNN7EXAMPLE", raw_url="", confidence=0.95, context={"severity": "critical"})
    p1 = Prediction(threat="Potential data breach", probability=0.9, evidence=["AKIA..."], confidence=0.85)
    
    async def test():
        report = await generate_report("tesla.com", [f1], [p1], 85.0, "critical")
        print("\n=== GENERATED REPORT ===\n")
        print(report)
        print("\n========================\n")
        
    asyncio.run(test())
