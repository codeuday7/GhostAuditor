import re
import httpx
import dns.asyncresolver
from engines.logger import pipeline_log

async def verify_domain(domain: str) -> dict:
    """Validate domain format, DNS resolution, HTTP reachability, and MX records."""
    result = {
        "valid": False,
        "resolved": False,
        "resolved_ips": [],
        "http_status": None,
        "response_time_ms": None,
        "has_mx": False,
        "email_enabled": False,
        "error": None
    }
    
    # 1. Format validation (forbearing regex for modern TLDs)
    domain_regex = re.compile(r'^[a-zA-Z0-9\-]+(?:\.[a-zA-Z0-9\-]+)*\.[a-zA-Z]{2,}$')
    if not domain_regex.match(domain):
        result["error"] = f"Invalid domain format: {domain}"
        pipeline_log("VERIFICATION", f"Invalid domain format: {domain}")
        return result
    
    result["valid"] = True
    
    # 2. DNS resolution
    resolver = dns.asyncresolver.Resolver()
    resolver.timeout = 5.0
    resolver.lifetime = 5.0
    
    try:
        answers = await resolver.resolve(domain, 'A')
        result["resolved"] = True
        result["resolved_ips"] = [rdata.to_text() for rdata in answers]
        pipeline_log("VERIFICATION", f"Resolved {domain} → {len(result['resolved_ips'])} IPs")
    except Exception as e:
        result["error"] = f"DNS resolution failed: {str(e)}"
        pipeline_log("VERIFICATION", f"DNS resolution failed for {domain}: {e}")
        return result
    
    # 3. HTTP reachability check
    try:
        async with httpx.AsyncClient(timeout=5.0, follow_redirects=True) as client:
            import time
            start = time.perf_counter()
            # Try HTTPS first, fall back to HTTP
            try:
                resp = await client.head(f"https://{domain}")
            except Exception:
                resp = await client.head(f"http://{domain}")
            elapsed = (time.perf_counter() - start) * 1000
            result["http_status"] = resp.status_code
            result["response_time_ms"] = round(elapsed)
            pipeline_log("VERIFICATION", f"HTTP check: {resp.status_code} in {elapsed:.0f}ms")
    except Exception as e:
        pipeline_log("VERIFICATION", f"HTTP reachability check failed: {e}")
    
    # 4. MX record check
    try:
        mx_answers = await resolver.resolve(domain, 'MX')
        if mx_answers:
            result["has_mx"] = True
            result["email_enabled"] = True
            pipeline_log("VERIFICATION", f"MX records found — email enabled")
    except Exception:
        pipeline_log("VERIFICATION", "No MX records found")
    
    return result

if __name__ == "__main__":
    import asyncio
    
    async def test():
        # Valid domain
        r = await verify_domain("google.com")
        print("google.com:", r)
        
        # Invalid domain
        r = await verify_domain("not-a-domain")
        print("not-a-domain:", r)
        
    asyncio.run(test())
