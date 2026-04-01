from models import Finding, FixSuggestion

# Remediation database mapping finding types to fix suggestions
_FIX_DATABASE = {
    "aws_access_key": {
        "title": "Rotate AWS Access Key Immediately",
        "description": "The exposed AWS access key must be deactivated and rotated. Go to AWS IAM Console → Users → Security Credentials → Deactivate the compromised key and create a new one. Audit CloudTrail logs for unauthorized usage.",
        "priority": 1
    },
    "aws_secret_key": {
        "title": "Rotate AWS Secret Key and Audit Access",
        "description": "Immediately rotate the AWS secret key pair. Review CloudTrail and S3 access logs for unauthorized activity. Enable MFA on the affected IAM user and consider implementing AWS Secrets Manager.",
        "priority": 1
    },
    "private_key_block": {
        "title": "Revoke and Replace Private Key",
        "description": "The exposed private key must be revoked immediately. Generate a new key pair, update all services using this key, and add the old key to your revocation list (CRL/OCSP). Scan for any certificates signed with this key.",
        "priority": 1
    },
    "github_token": {
        "title": "Revoke and Regenerate GitHub Token",
        "description": "Go to GitHub Settings → Developer Settings → Personal Access Tokens → Revoke the compromised token. Generate a new token with minimum required scopes. Audit repository access logs for unauthorized activity.",
        "priority": 1
    },
    "stripe_key": {
        "title": "Rotate Stripe API Key",
        "description": "Log into the Stripe Dashboard → Developers → API Keys → Roll the compromised key immediately. Review recent transactions for unauthorized charges. Enable Stripe Radar for fraud detection.",
        "priority": 1
    },
    "google_api_key": {
        "title": "Restrict or Regenerate Google API Key",
        "description": "Go to Google Cloud Console → APIs & Services → Credentials → Regenerate the key. Apply API restrictions (HTTP referrer, IP address, or API restrictions) to the new key to limit exposure.",
        "priority": 2
    },
    "slack_token": {
        "title": "Revoke Slack Token and Audit Channels",
        "description": "Revoke the compromised Slack token via Slack Admin → App Management. Review message history and channel access for unauthorized activity. Generate a new token with minimal scopes.",
        "priority": 2
    },
    "generic_password": {
        "title": "Change Exposed Password and Enable MFA",
        "description": "Immediately change the exposed password across all services where it was used. Enable multi-factor authentication (MFA). Consider implementing a password manager and enforce password complexity policies.",
        "priority": 2
    },
    "generic_secret": {
        "title": "Rotate Exposed Secret and Review Access",
        "description": "Rotate the exposed secret/API key. Audit access logs for unauthorized usage. Store secrets in a secrets management solution (e.g., HashiCorp Vault, AWS Secrets Manager) instead of code repositories.",
        "priority": 2
    },
    "email": {
        "title": "Address Email Exposure",
        "description": "Monitor the exposed email address for phishing attempts and credential stuffing. Consider using alias emails for public-facing services. Enable MFA on the associated account.",
        "priority": 3
    },
}

# Misconfiguration-specific fixes
_MISCONFIG_FIXES = {
    "spf": {
        "title": "Fix SPF DNS Record — Remove '+all'",
        "description": "Update your SPF TXT record to use '-all' (hard fail) or '~all' (soft fail) instead of '+all'. The current configuration allows any server to send emails on behalf of your domain, enabling phishing attacks. Example: 'v=spf1 include:_spf.google.com -all'",
        "priority": 1
    },
    "dmarc": {
        "title": "Add DMARC DNS Record",
        "description": "Create a DMARC TXT record at '_dmarc.yourdomain.com'. Start with monitoring mode: 'v=DMARC1; p=none; rua=mailto:dmarc@yourdomain.com'. Gradually move to 'p=quarantine' then 'p=reject' after reviewing reports.",
        "priority": 2
    },
    "s3": {
        "title": "Restrict S3 Bucket Access",
        "description": "Review and restrict the S3 bucket policy to deny public access. Enable S3 Block Public Access at the account level. Use AWS Config rules to automatically detect and remediate public bucket access.",
        "priority": 1
    }
}

def suggest_fixes(findings: list[Finding]) -> list[FixSuggestion]:
    """Generate actionable fix suggestions based on finding types."""
    fixes = []
    seen_types = set()
    
    for f in findings:
        severity = f.context.get("severity", "info")
        
        # Handle credential/secret findings
        if f.type in _FIX_DATABASE and f.type not in seen_types:
            seen_types.add(f.type)
            fix_data = _FIX_DATABASE[f.type]
            fixes.append(FixSuggestion(
                finding_type=f.type,
                severity=severity,
                title=fix_data["title"],
                description=fix_data["description"],
                priority=fix_data["priority"]
            ))
        
        # Handle misconfiguration findings
        elif f.type == "misconfiguration" and f.type not in seen_types:
            val_lower = f.value.lower()
            if "spf" in val_lower and "spf" not in seen_types:
                seen_types.add("spf")
                fix = _MISCONFIG_FIXES["spf"]
                fixes.append(FixSuggestion(
                    finding_type="misconfiguration_spf",
                    severity=severity,
                    title=fix["title"],
                    description=fix["description"],
                    priority=fix["priority"]
                ))
            elif "dmarc" in val_lower and "dmarc" not in seen_types:
                seen_types.add("dmarc")
                fix = _MISCONFIG_FIXES["dmarc"]
                fixes.append(FixSuggestion(
                    finding_type="misconfiguration_dmarc",
                    severity=severity,
                    title=fix["title"],
                    description=fix["description"],
                    priority=fix["priority"]
                ))
            elif f.source == "s3" and "s3" not in seen_types:
                seen_types.add("s3")
                fix = _MISCONFIG_FIXES["s3"]
                fixes.append(FixSuggestion(
                    finding_type="misconfiguration_s3",
                    severity=severity,
                    title=fix["title"],
                    description=fix["description"],
                    priority=fix["priority"]
                ))
    
    # Sort by priority (1 = highest)
    fixes.sort(key=lambda x: x.priority)
    return fixes

if __name__ == "__main__":
    test = [
        Finding(source="github", type="aws_access_key", value="AKIA...", raw_url="", confidence=0.95, context={"severity": "critical"}),
        Finding(source="dns", type="misconfiguration", value="Dangerously open SPF: v=spf1 +all", raw_url="", confidence=0.95, context={"severity": "medium"}),
        Finding(source="dns", type="misconfiguration", value="Missing DMARC record", raw_url="", confidence=0.85, context={"severity": "medium"}),
    ]
    fixes = suggest_fixes(test)
    for fix in fixes:
        print(f"[P{fix.priority}] {fix.title}")
        print(f"   {fix.description[:80]}...")
        print()
