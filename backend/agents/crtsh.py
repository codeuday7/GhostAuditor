import json
from typing import List
from models import Finding
from agents.base import BaseAgent

class CrtshAgent(BaseAgent):
    async def scan(self, domain: str) -> list[Finding]:
        url = f"https://crt.sh/?q=%.{domain}&output=json"
        
        response = await self._safe_request(url)
        
        if not response or response.status_code != 200:
            print(f"Warning: crt.sh API request failed or returned non-200 status.")
            return []
            
        try:
            data = response.json()
        except json.JSONDecodeError:
            print(f"Warning: crt.sh returned invalid JSON.")
            return []

        findings = []
        seen_subdomains = set()
        
        for item in data:
            name_value = item.get("name_value", "")
            issuer_name = item.get("issuer_name", "Unknown")
            not_before = item.get("not_before", "Unknown")
            
            subdomains = [s.strip().lower() for s in name_value.splitlines() if s.strip()]
            
            for sub in subdomains:
                sub = sub.replace("*.", "")
                
                if sub.endswith(domain) and sub not in seen_subdomains:
                    seen_subdomains.add(sub)
                    
                    findings.append(Finding(
                        source="crtsh",
                        type="subdomain",
                        value=sub,
                        raw_url=f"https://crt.sh/?q=%.{domain}",
                        confidence=0.99,
                        context={"issuer": issuer_name, "not_before": not_before}
                    ))
                    
        return findings

if __name__ == "__main__":
    import asyncio
    results = asyncio.run(CrtshAgent().scan("tesla.com"))
    print(f"Found {len(results)} findings")
    for r in list(results)[:5]:
        print(r.model_dump())
