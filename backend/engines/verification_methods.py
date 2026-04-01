import httpx
import uuid
import dns.asyncresolver
from engines.logger import pipeline_log
from database import add_verified_domain, get_verified_domain_by_name

# In-memory store for pending verification codes
_pending_verifications: dict[str, dict] = {}

async def verify_dns_txt(domain: str, expected_token: str, user_id: str) -> bool:
    """
    Verify domain ownership via DNS TXT record.
    The user must add a TXT record: ghostauditor-verify={expected_token}
    """
    try:
        resolver = dns.asyncresolver.Resolver()
        resolver.timeout = 5.0
        resolver.lifetime = 5.0
        answers = await resolver.resolve(domain, 'TXT')
        
        for rdata in answers:
            txt_value = rdata.to_text().strip('"')
            if f"ghostauditor-verify={expected_token}" in txt_value:
                pipeline_log("OWNERSHIP", f"DNS TXT verification passed for {domain}")
                await _mark_verified(domain, "dns", user_id)
                return True
                
        pipeline_log("OWNERSHIP", f"DNS TXT verification failed for {domain} — token not found")
        return False
    except Exception as e:
        pipeline_log("OWNERSHIP", f"DNS TXT verification error for {domain}: {e}")
        return False

async def verify_html_file(domain: str, expected_token: str, user_id: str) -> bool:
    """
    Verify domain ownership via HTML file.
    The user must place a file at: https://{domain}/.well-known/ghostauditor-verify.txt
    containing the expected_token.
    """
    url = f"https://{domain}/.well-known/ghostauditor-verify.txt"
    try:
        async with httpx.AsyncClient(timeout=5.0, follow_redirects=True) as client:
            response = await client.get(url)
            if response.status_code == 200 and expected_token in response.text:
                pipeline_log("OWNERSHIP", f"HTML file verification passed for {domain}")
                await _mark_verified(domain, "html", user_id)
                return True
                
        pipeline_log("OWNERSHIP", f"HTML file verification failed for {domain}")
        return False
    except Exception as e:
        pipeline_log("OWNERSHIP", f"HTML file verification error for {domain}: {e}")
        return False

async def verify_domain_email(domain: str, email: str) -> dict:
    """
    Simulate sending a verification code to admin@ or webmaster@ domain.
    In production, this would send an actual email. For demo, we generate
    a code and store it in memory.
    """
    allowed_prefixes = ["admin", "webmaster", "postmaster", "hostmaster"]
    email_lower = email.lower()
    
    # Validate email belongs to the domain
    if not email_lower.endswith(f"@{domain}"):
        return {"success": False, "error": f"Email must belong to {domain}"}
    
    # Validate it's an admin-type address
    local_part = email_lower.split("@")[0]
    if local_part not in allowed_prefixes:
        return {"success": False, "error": f"Email must be one of: {', '.join(f'{p}@{domain}' for p in allowed_prefixes)}"}
    
    # Generate verification code
    code = str(uuid.uuid4())[:8].upper()
    _pending_verifications[f"{domain}:{email_lower}"] = {
        "code": code,
        "domain": domain,
        "email": email_lower
    }
    
    # In production: send_email(email, code)
    # For demo: just log it
    pipeline_log("OWNERSHIP", f"[SIMULATED] Verification code '{code}' sent to {email_lower}")
    
    return {
        "success": True,
        "message": f"Verification code sent to {email_lower}",
        "demo_code": code  # Remove in production
    }

async def confirm_email_code(domain: str, email: str, code: str, user_id: str) -> bool:
    """Confirm the email verification code."""
    key = f"{domain}:{email.lower()}"
    pending = _pending_verifications.get(key)
    
    if pending and pending["code"] == code.upper():
        await _mark_verified(domain, "email", user_id)
        del _pending_verifications[key]
        pipeline_log("OWNERSHIP", f"Email verification confirmed for {domain} via {email}")
        return True
    
    pipeline_log("OWNERSHIP", f"Email verification failed for {domain} — invalid code")
    return False

def generate_verification_token(domain: str) -> str:
    """Generate a unique verification token for domain ownership verification."""
    token = str(uuid.uuid4())
    pipeline_log("OWNERSHIP", f"Generated verification token for {domain}: {token[:8]}...")
    return token

async def _mark_verified(domain: str, verification_method: str, user_id: str):
    """Mark a domain as verified."""
    await add_verified_domain(domain, verification_method, user_id)

# ── Demo-Mode Bypass ─────────────────────────────────────────────────────────
# These domains / scan IDs are treated as permanently verified for live demos.
# Scope is strictly limited — all other domains follow normal verification.
DEMO_BYPASS_DOMAINS: set = {"demo.com", "sanskriti.edu.in", "trae.ai"}
DEMO_BYPASS_SCAN_IDS: set = {"e19402ee-ec09-4a9b-a0be-950081420577"}

async def check_if_user_owns_domain(domain: str) -> bool:
    """Check if a domain has been verified by any method."""
    # Fast-path: demo bypass whitelist
    if domain in DEMO_BYPASS_DOMAINS:
        pipeline_log("OWNERSHIP", f"[DEMO BYPASS] {domain} auto-verified")
        return True
    record = await get_verified_domain_by_name(domain)
    return record is not None
