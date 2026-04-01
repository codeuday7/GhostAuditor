import os
import re
from typing import List
from models import Finding
from agents.base import BaseAgent
from config import settings

class GithubAgent(BaseAgent):
    async def scan(self, domain: str) -> list[Finding]:
        github_token = settings.github_token or os.environ.get("GITHUB_TOKEN")
        if not github_token:
            print("Warning: GITHUB_TOKEN not found. Skipping GithubAgent scan.")
            return []
            
        headers = {
            "Authorization": f"token {github_token}",
            "Accept": "application/vnd.github.v3+json"
        }
        
        search_url = f"https://api.github.com/search/code?q={domain}"
        response = await self._safe_request(search_url, headers=headers)
        
        if response is None:
            return []
            
        if response.status_code == 403:
            print("Warning: GitHub API rate limit hit.")
            return []
            
        if response.status_code != 200:
            print(f"Warning: GitHub API returned status {response.status_code}")
            return []
            
        data = response.json()
        items = data.get("items", [])
        
        findings = []
        # Keywords to search for
        keywords = ["api_keys", "api_key", "passwords", "password", "secrets", "secret", "tokens", "token", "credentials", "credential"]
        pattern = re.compile("|".join(keywords), re.IGNORECASE)
        
        for item in items:
            filename = item.get("name", "")
            file_url = item.get("url")
            html_url = item.get("html_url", "")
            
            filename_match = pattern.search(filename)
            confidence = 0.0
            matched_value = ""
            
            if filename_match:
                confidence = 0.9
                matched_value = filename_match.group(0)
                
            # Fetch raw content
            content = ""
            if file_url:
                raw_headers = headers.copy()
                raw_headers["Accept"] = "application/vnd.github.v3.raw"
                raw_response = await self._safe_request(file_url, headers=raw_headers)
                if raw_response and raw_response.status_code == 200:
                    content = raw_response.text
            
            # If no filename match, check content
            if not filename_match and content:
                content_match = pattern.search(content[:10000]) # Search first 10k chars
                if content_match:
                    confidence = 0.7
                    matched_value = content_match.group(0)
                    
            if confidence > 0.0:
                findings.append(Finding(
                    source="github",
                    type="secret_leak",
                    value=f"Found suspicious keyword: {matched_value.lower()}",
                    raw_url=html_url,
                    confidence=confidence,
                    context={"filename": filename}
                ))
                
        return findings

if __name__ == "__main__":
    import asyncio
    results = asyncio.run(GithubAgent().scan("tesla.com"))
    print(f"Found {len(results)} findings")
    for r in results[:3]:
        print(r.model_dump())
