import asyncio
import httpx
from typing import List
from models import Finding
from agents.base import BaseAgent

class S3Agent(BaseAgent):
    async def scan(self, domain: str) -> list[Finding]:
        # Extract base name like 'tesla' from 'tesla.com'
        base_name = domain.split('.')[0]
        
        suffixes = [
            "", "-backup", "-dev", "-prod", "-assets",
            "-data", "-logs", "-public", "-private", "-internal"
        ]
        
        bucket_names = [f"{base_name}{suffix}" for suffix in suffixes]
        findings = []

        async def check_bucket(name: str):
            urls = [
                f"https://{name}.s3.amazonaws.com",
                f"https://s3.amazonaws.com/{name}"
            ]
            
            async with httpx.AsyncClient(timeout=3.0) as client:
                for url in urls:
                    try:
                        response = await client.head(url)
                        status = response.status_code
                        
                        if status == 200:
                            findings.append(Finding(
                                source="s3",
                                type="misconfiguration",
                                value=f"Public S3 bucket found: {name}",
                                raw_url=url,
                                confidence=0.99,
                                context={"status": status, "bucket_name": name}
                            ))
                            break  # Found bucket, skip alternative URL format
                        elif status == 403:
                            findings.append(Finding(
                                source="s3",
                                type="intel",
                                value=f"Private S3 bucket exists: {name}",
                                raw_url=url,
                                confidence=0.8,
                                context={"status": status, "bucket_name": name}
                            ))
                            break  # Found bucket, skip alternative URL format
                        # 404 or other statuses -> move to next url or skip
                    except httpx.RequestError:
                        pass # Ignore connection/timeout errors
                    except Exception as e:
                        pass # Ignore other exceptions

        # Run all bucket checks concurrently
        tasks = [check_bucket(name) for name in bucket_names]
        await asyncio.gather(*tasks)
        
        return findings

if __name__ == "__main__":
    results = asyncio.run(S3Agent().scan("tesla.com"))
    print(f"Found {len(results)} findings")
    for r in results[:5]:
        print(r.model_dump())
