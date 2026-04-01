import asyncio
import httpx
import ssl
import socket
import json
import time
from datetime import datetime, timezone
import dns.resolver
from config import settings
from engines.logger import pipeline_log

# LRU Cache logic
_cache: dict[str, tuple[dict, float]] = {}
_CACHE_TTL = 3600  # 1 hour cache for real OSINT

async def get_dns(domain: str) -> dict:
    """Fetch basic DNS records."""
    try:
        def fetch():
            res = {}
            resolver = dns.resolver.Resolver()
            resolver.timeout = 3
            resolver.lifetime = 3
            
            try:
                a_answers = resolver.resolve(domain, 'A')
                res['A'] = [r.to_text() for r in a_answers]
            except Exception:
                res['A'] = []
                
            try:
                mx_answers = resolver.resolve(domain, 'MX')
                res['MX'] = [r.to_text() for r in mx_answers]
            except Exception:
                res['MX'] = []
                
            try:
                ns_answers = resolver.resolve(domain, 'NS')
                res['NS'] = [r.to_text() for r in ns_answers]
            except Exception:
                res['NS'] = []
                
            return res
            
        return await asyncio.to_thread(fetch)
    except Exception as e:
        pipeline_log("OSINT", f"DNS fetch failed: {e}")
        return {"A": [], "MX": [], "NS": []}

async def get_ssl(domain: str) -> dict:
    """Check HTTPS and SSL certificate."""
    try:
        def fetch_dict():
            context = ssl.create_default_context()
            try:
                with socket.create_connection((domain, 443), timeout=4) as sock:
                    with context.wrap_socket(sock, server_hostname=domain) as ssock:
                        cert = ssock.getpeercert()
                        not_after = cert.get('notAfter', '')
                        issuer = dict(x[0] for x in cert.get('issuer', []))
                        
                        days_left = -1
                        if not_after:
                            try:
                                exp_date = datetime.strptime(not_after, "%b %d %H:%M:%S %Y %Z")
                                days_left = (exp_date - datetime.utcnow()).days
                            except Exception:
                                pass
                        
                        return {
                            "valid": True, 
                            "issuer": issuer.get('organizationName', 'Unknown'),
                            "expires": not_after,
                            "days_left": days_left,
                            "error": None
                        }
            except Exception as e:
                return {"valid": False, "error": str(e), "days_left": -1}

        return await asyncio.to_thread(fetch_dict)
    except Exception as e:
        pipeline_log("OSINT", f"SSL fetch failed: {e}")
        return {"valid": False, "error": "Fetch failed", "days_left": -1}

async def get_headers(domain: str) -> dict:
    """Check HTTP security headers."""
    try:
        url = f"https://{domain}"
        async with httpx.AsyncClient(timeout=6.0, verify=False, follow_redirects=True) as client:
            resp = await client.get(url)
            headers = {k.lower(): v for k, v in resp.headers.items()}
            
            checks = [
                "strict-transport-security",
                "content-security-policy",
                "x-frame-options",
                "x-content-type-options"
            ]
            
            missing = [h for h in checks if h not in headers]
            return {
                "status_code": resp.status_code,
                "missing_headers": missing,
                "missing_count": len(missing),
                "server": headers.get("server", "Unknown")
            }
    except Exception as e:
        pipeline_log("OSINT", f"Headers fetch failed: {e}")
        return {"status_code": 0, "missing_headers": [], "missing_count": 0, "server": "Unknown"}

async def get_subdomains(domain: str) -> dict:
    """Fetch subdomains from SecurityTrails."""
    api_key = settings.securitytrails_api_key
    if not api_key:
        pipeline_log("OSINT", "SecurityTrails API key missing. Skipping subdomains.")
        return {"subdomains": [], "count": 0}
        
    try:
        url = f"https://api.securitytrails.com/v1/domain/{domain}/subdomains"
        headers = {
            "accept": "application/json",
            "APIKEY": api_key
        }
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(url, headers=headers)
            if resp.status_code == 200:
                data = resp.json()
                subs = data.get("subdomains", [])
                full_subs = [f"{s}.{domain}" for s in subs[:100]] # Cap to keep payload reasonable
                return {"subdomains": full_subs, "count": data.get("subdomain_count", len(subs))}
            else:
                pipeline_log("OSINT", f"SecurityTrails returned {resp.status_code}")
                return {"subdomains": [], "count": 0}
    except Exception as e:
        pipeline_log("OSINT", f"Subdomains fetch failed: {e}")
        return {"subdomains": [], "count": 0}

async def get_shodan(domain: str) -> dict:
    """Fetch internet exposure from Shodan API via async HTTP."""
    api_key = settings.shodan_api_key
    if not api_key:
        pipeline_log("OSINT", "Shodan API key missing. Skipping exposure.")
        return {"open_ports": [], "services": [], "count": 0}
        
    try:
        def fetch_ip():
            resolver = dns.resolver.Resolver()
            resolver.timeout = 2
            resolver.lifetime = 2
            a_records = resolver.resolve(domain, 'A')
            return a_records[0].to_text()
            
        ip = await asyncio.to_thread(fetch_ip)
        
        url = f"https://api.shodan.io/shodan/host/{ip}?key={api_key}"
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                data = resp.json()
                ports = data.get("ports", [])
                services = []
                for item in data.get("data", []):
                    port = item.get("port")
                    product = item.get("product", "")
                    if product:
                        services.append(f"{product} (Port {port})")
                return {"open_ports": ports, "services": services, "count": len(ports)}
            else:
                pipeline_log("OSINT", f"Shodan returned {resp.status_code}")
                return {"open_ports": [], "services": [], "count": 0}
    except Exception as e:
        pipeline_log("OSINT", f"Shodan fetch failed: {e}")
        return {"open_ports": [], "services": [], "count": 0}

async def real_osint_scan(domain: str) -> dict:
    """Run all passive OSINT tasks in parallel with a global timeout."""
    # Check cache
    if domain in _cache:
        cached_data, cached_time = _cache[domain]
        if (time.time() - cached_time) < _CACHE_TTL:
            pipeline_log("OSINT", f"Cache hit for {domain}")
            return cached_data
            
    pipeline_log("OSINT", f"Starting real OSINT scan for {domain}")
    
    dns_task = asyncio.create_task(get_dns(domain))
    ssl_task = asyncio.create_task(get_ssl(domain))
    headers_task = asyncio.create_task(get_headers(domain))
    subdomains_task = asyncio.create_task(get_subdomains(domain))
    shodan_task = asyncio.create_task(get_shodan(domain))
    
    try:
        dns, ssl_res, headers, subdomains, shodan = await asyncio.wait_for(
            asyncio.gather(
                dns_task, ssl_task, headers_task, subdomains_task, shodan_task, 
                return_exceptions=True
            ),
            timeout=20.0
        )
    except asyncio.TimeoutError:
        pipeline_log("OSINT", f"Global OSINT timeout reached for {domain}")
        dns = dns_task.result() if dns_task.done() and not dns_task.exception() else {"A": [], "MX": [], "NS": []}
        ssl_res = ssl_task.result() if ssl_task.done() and not ssl_task.exception() else {"valid": False, "error": "Timeout", "days_left": -1}
        headers = headers_task.result() if headers_task.done() and not headers_task.exception() else {"status_code": 0, "missing_headers": [], "missing_count": 0, "server": "Unknown"}
        subdomains = subdomains_task.result() if subdomains_task.done() and not subdomains_task.exception() else {"subdomains": [], "count": 0}
        shodan = shodan_task.result() if shodan_task.done() and not shodan_task.exception() else {"open_ports": [], "services": [], "count": 0}

    # Handle exceptions from gather
    if isinstance(dns, Exception): dns = {"A": [], "MX": [], "NS": []}
    if isinstance(ssl_res, Exception): ssl_res = {"valid": False, "error": str(ssl_res), "days_left": -1}
    if isinstance(headers, Exception): headers = {"status_code": 0, "missing_headers": [], "missing_count": 0, "server": "Unknown"}
    if isinstance(subdomains, Exception): subdomains = {"subdomains": [], "count": 0}
    if isinstance(shodan, Exception): shodan = {"open_ports": [], "services": [], "count": 0}

    result = {
        "dns": dns,
        "ssl": ssl_res,
        "headers": headers,
        "subdomains": subdomains,
        "exposure": shodan,
        "reputation": {} # Optional
    }
    
    # Save to cache
    _cache[domain] = (result, time.time())
    
    return result
