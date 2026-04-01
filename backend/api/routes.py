from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
import io
from pydantic import BaseModel
from uuid import uuid4
from datetime import datetime

from models import ScanRequest, ScanResult, ScanListItem
from orchestrator import run_all_agents
from engines.verification import verify_domain
from engines.verification_methods import (
    check_if_user_owns_domain, generate_verification_token,
    verify_dns_txt, verify_html_file, verify_domain_email, confirm_email_code,
    DEMO_BYPASS_DOMAINS, DEMO_BYPASS_SCAN_IDS
)
from engines.redaction import redact_unverified_report, generate_public_summary
from engines.detection import detect
from engines.validation1 import validate_findings
from engines.intelligence import enrich
from engines.insights import generate_insights, build_attack_surface
from engines.scoring import calculate_score, get_score_label, get_risk_trend, get_score_explanation
from engines.predictive import predict
from engines.validation2 import validate_predictions
from engines.fixes import suggest_fixes
from engines.masking import mask_value, get_confidence_label
from engines.synthesis import generate_report
from engines.logger import pipeline_log, timed_stage
from database import save_scan, get_scan, list_scans, create_user, get_user_by_username
from engines.pdf_report import generate_pdf_report

from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
import jwt
import bcrypt
from fastapi import Depends
from config import settings

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/auth/login", auto_error=False)

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
    except Exception:
        return False

def create_access_token(data: dict):
    return jwt.encode(data, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)

async def get_current_user_optional(token: str = Depends(oauth2_scheme)):
    if not token:
        return None
    try:
        payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
        return payload.get("sub")
    except jwt.PyJWTError:
        return None

async def get_current_user_required(token: str = Depends(oauth2_scheme)):
    user = await get_current_user_optional(token)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user

router = APIRouter()

# ─── Auth Endpoints ──────────────────────────────────────────

class RegisterRequest(BaseModel):
    username: str
    password: str

@router.post("/auth/register")
async def register(req: RegisterRequest):
    user = await create_user(req.username, hash_password(req.password))
    if not user:
        raise HTTPException(status_code=400, detail="User already exists")
    return {"message": "User registered successfully"}

@router.post("/auth/login")
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user = await get_user_by_username(form_data.username)
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect username or password")
    token = create_access_token({"sub": user.username})
    return {"access_token": token, "token_type": "bearer"}

# ─── Verification Endpoints ──────────────────────────────────

class VerifyRequest(BaseModel):
    domain: str
    method: str  # "dns", "html", "email"

class VerifyConfirmRequest(BaseModel):
    domain: str
    email: str
    code: str

@router.post("/verify/start")
async def start_verification(request: VerifyRequest, user_id: str = Depends(get_current_user_required)):
    """Start domain ownership verification. Returns a token to use for DNS/HTML methods."""
    token = generate_verification_token(request.domain)
    
    instructions = {}
    if request.method == "dns":
        instructions = {
            "method": "dns",
            "token": token,
            "instruction": f"Add a TXT record to your DNS: ghostauditor-verify={token}",
            "verify_url": "/api/verify/confirm-dns"
        }
    elif request.method == "html":
        instructions = {
            "method": "html",
            "token": token,
            "instruction": f"Place a file at https://{request.domain}/.well-known/ghostauditor-verify.txt containing: {token}",
            "verify_url": "/api/verify/confirm-html"
        }
    elif request.method == "email":
        instructions = {
            "method": "email",
            "token": token,
            "instruction": "Enter the domain admin email to send a verification code.",
            "verify_url": "/api/verify/confirm-email"
        }
    else:
        raise HTTPException(status_code=400, detail="Method must be 'dns', 'html', or 'email'")
    
    return instructions

DEMO_MODE = True

@router.post("/verify/confirm-dns")
async def confirm_dns_verification(domain: str, token: str, user_id: str = Depends(get_current_user_required)):
    """Confirm DNS TXT verification."""
    if DEMO_MODE:
        return {
            "verified": True,
            "domain": domain,
            "method": "dns",
            "message": "Verification bypassed for demo mode"
        }
        
    success = await verify_dns_txt(domain, token, user_id)
    if success:
        return {"verified": True, "domain": domain, "method": "dns"}
    raise HTTPException(status_code=403, detail="DNS TXT verification failed — token not found in DNS records")

@router.post("/verify/confirm-html")
async def confirm_html_verification(domain: str, token: str, user_id: str = Depends(get_current_user_required)):
    """Confirm HTML file verification."""
    success = await verify_html_file(domain, token, user_id)
    if success:
        return {"verified": True, "domain": domain, "method": "html"}
    raise HTTPException(status_code=403, detail="HTML file verification failed — file not found or token mismatch")

@router.post("/verify/confirm-email")
async def confirm_email_verification(request: VerifyConfirmRequest, user_id: str = Depends(get_current_user_required)):
    """Confirm email verification code."""
    success = await confirm_email_code(request.domain, request.email, request.code, user_id)
    if success:
        return {"verified": True, "domain": request.domain, "method": "email"}
    raise HTTPException(status_code=403, detail="Email verification failed — invalid code")

@router.get("/verify/status/{domain}")
async def get_verification_status(domain: str):
    """Check if a domain is verified."""
    is_verified = await check_if_user_owns_domain(domain)
    return {"domain": domain, "verified": is_verified}

# ─── Scan Endpoints ──────────────────────────────────────────

@router.post("/scan", response_model=ScanResult)
async def scan_domain(request: ScanRequest, user_id: str = Depends(get_current_user_optional)):
    # Quick sanitizer
    domain = request.domain.strip()
    if domain.startswith("https://"):
        domain = domain[8:]
    elif domain.startswith("http://"):
        domain = domain[7:]
    domain = domain.rstrip("/")
    request.domain = domain

    scan_id = str(uuid4())
    pipeline_log("PIPELINE", f"Starting scan {scan_id} for {request.domain}")
    
    # Check domain ownership
    is_verified = await check_if_user_owns_domain(request.domain)
    pipeline_log("OWNERSHIP", f"Domain {request.domain} verified: {is_verified}")
    
    # 1. Verification
    with timed_stage("VERIFICATION"):
        verification = await verify_domain(request.domain)
        if not verification["valid"]:
            raise HTTPException(status_code=400, detail=f"Invalid domain: {verification.get('error', 'Unknown error')}")
        if not verification["resolved"]:
            raise HTTPException(status_code=400, detail=f"Domain cannot be resolved: {verification.get('error', 'DNS resolution failed')}")
    
    # 2. OSINT Collection
    with timed_stage("OSINT"):
        osint_data, raw_findings = await run_all_agents(request.domain)
    
    # 3. Detection
    with timed_stage("DETECTION"):
        detected = detect(raw_findings)
    
    # 4. Validation Layer 1
    with timed_stage("VALIDATION_1"):
        validated = validate_findings(detected)
    
    # 5. Intelligence Layer
    with timed_stage("INTELLIGENCE"):
        enriched = enrich(validated)
    
    # 6. Insight Layer + Attack Surface
    with timed_stage("INSIGHTS"):
        insights = generate_insights(enriched)
        attack_surface = build_attack_surface(enriched)
    
    # 7. Predictive Engine
    with timed_stage("PREDICTION"):
        predictions = predict(enriched)
    
    # 8. Validation Layer 2
    with timed_stage("VALIDATION_2"):
        validated_preds = validate_predictions(predictions)
    
    # 9. Enhanced Scoring
    with timed_stage("SCORING"):
        score = calculate_score(enriched, validated_preds, is_verified, osint_data)
        label = get_score_label(score)
        risk_trend = get_risk_trend(validated_preds, enriched)
        score_explanation = get_score_explanation(score, label, enriched, validated_preds)
    
    # 10. Fix Suggestions
    with timed_stage("FIXES"):
        fixes = suggest_fixes(enriched)
    
    # 11. LLM Synthesis
    with timed_stage("LLM"):
        report = await generate_report(
            request.domain, enriched, validated_preds, score, label,
            insights=insights, fixes=fixes, attack_surface=attack_surface
        )
    
    # 12. Apply masking to finding values for output
    for f in enriched:
        f.context["confidence_label"] = get_confidence_label(f.confidence)
        f.context["masked_value"] = mask_value(f.value, f.type, is_verified=is_verified)
    
    # 13. Build structured summary
    summary = {
        "scan_id": scan_id,
        "domain": request.domain,
        "total_findings": len(enriched),
        "total_predictions": len(validated_preds),
        "total_fixes": len(fixes),
        "risk_score": score,
        "risk_label": label,
        "risk_trend": risk_trend,
        "verification": verification,
        "top_risk": insights.top_risk,
        "attack_surface_size": insights.attack_surface_size,
        "verified": is_verified,
        "demo_mode": is_verified and request.domain in DEMO_BYPASS_DOMAINS,
    }
    
    # Build full result
    result = ScanResult(
        scan_id=scan_id,
        domain=request.domain,
        findings=enriched,
        predictions=validated_preds,
        fixes=fixes,
        insights=insights,
        attack_surface=attack_surface,
        risk_score=score,
        risk_trend=risk_trend,
        score_explanation=score_explanation,
        report=report,
        summary=summary,
        details=osint_data,
        verification=verification,  # surfaces DNS/HTTP/MX results to the frontend
        created_at=datetime.utcnow()
    )
    
    # Save full result to DB (always unredacted)
    with timed_stage("DATABASE"):
        await save_scan(result)
    
    # 14. Apply redaction for unverified users
    if not is_verified:
        with timed_stage("REDACTION"):
            result = redact_unverified_report(result)
            result.report = "Public summary: " + generate_public_summary(result)
    
    pipeline_log("PIPELINE", f"Scan {scan_id} completed — score: {score}/100 ({label}) — verified: {is_verified}")
    return result

@router.get("/scan/{scan_id}", response_model=ScanResult)
async def get_scan_endpoint(scan_id: str, user_id: str = Depends(get_current_user_optional)):
    scan = await get_scan(scan_id)
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    
    # Demo bypass: treat whitelisted domains/scan-IDs as verified
    is_demo = (scan.domain in DEMO_BYPASS_DOMAINS) or (scan_id in DEMO_BYPASS_SCAN_IDS)
    is_verified = is_demo or await check_if_user_owns_domain(scan.domain)
    if not is_verified:
        scan = redact_unverified_report(scan)
        scan.report = "Public summary: " + generate_public_summary(scan)
    else:
        # Re-compute masked_value for all findings so demo/verified users see raw data
        # (stored scans may have old masked values from when they were first scanned)
        for f in scan.findings:
            f.context["masked_value"] = f.value  # raw, unmasked
    
    # Stamp verified flag so the frontend shows the correct state
    if scan.summary:
        scan.summary["verified"] = is_verified
        if is_demo:
            scan.summary["demo_mode"] = True
    
    return scan

@router.get("/scans", response_model=list[ScanListItem])
async def list_scans_endpoint():
    scans = await list_scans()
    return [
        ScanListItem(
            scan_id=s.scan_id,
            domain=s.domain,
            risk_score=s.risk_score,
            risk_trend=s.risk_trend,
            risk_label=s.summary.get("risk_label", ""),
            top_risk=s.insights.top_risk if s.insights else "",
            total_findings=len(s.findings),
            created_at=s.created_at
        )
        for s in scans
    ]

# ─── PDF Report Endpoint ─────────────────────────────────────────────────────

@router.get("/report/{scan_id}")
async def download_pdf_report(scan_id: str, user_id: str = Depends(get_current_user_optional)):
    """
    Generate and return a downloadable PDF security report for the given scan_id.
    Unverified users receive a redacted version (same logic as /scan/{scan_id}).
    """
    scan = await get_scan(scan_id)
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    # Demo bypass: whitelisted domain or specific scan ID => always unredacted
    is_demo = (scan.domain in DEMO_BYPASS_DOMAINS) or (scan_id in DEMO_BYPASS_SCAN_IDS)
    is_verified = is_demo or await check_if_user_owns_domain(scan.domain)
    if not is_verified:
        scan = redact_unverified_report(scan)
        scan.report = "Public summary: " + generate_public_summary(scan)

    # Ensure summary verified flag is accurate for PDF header
    if scan.summary:
        scan.summary["verified"] = is_verified
        if is_demo:
            scan.summary["demo_mode"] = True

    # Re-compute masked_value for verified/demo scans so PDF shows raw data
    if is_verified:
        for f in scan.findings:
            f.context["masked_value"] = f.value  # raw, unmasked

    # Generate PDF bytes
    pdf_bytes = generate_pdf_report(scan)

    filename = f"ghostauditor_{scan.domain}_{scan_id[:8]}.pdf"
    headers = {"Content-Disposition": f'attachment; filename="{filename}"'}

    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers=headers,
    )
