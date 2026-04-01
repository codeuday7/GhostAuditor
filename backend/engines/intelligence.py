from typing import List
from models import Finding

def enrich(findings: list[Finding]) -> list[Finding]:
    has_github_secret = False
    has_public_s3 = False
    subdomain_count = 0
    has_credentials = False

    credential_types = {
        "aws_access_key", "aws_secret_key", "github_token", "stripe_key",
        "google_api_key", "slack_token", "private_key_block", 
        "generic_password", "generic_secret"
    }

    # First pass: analyze global state
    for f in findings:
        if "tags" not in f.context:
            f.context["tags"] = []

        if f.source == "github" and f.type in credential_types:
            has_github_secret = True
            
        if f.source == "s3" and f.type == "misconfiguration":
            has_public_s3 = True

        if f.type == "subdomain":
            subdomain_count += 1
            
        if f.type in credential_types:
            has_credentials = True

    # Second pass: apply tags and severity
    severity_map = {
       "aws_access_key":    "critical",
       "aws_secret_key":    "critical",
       "private_key_block": "critical",
       "github_token":      "high",
       "stripe_key":        "critical",
       "google_api_key":    "high",
       "slack_token":       "medium",
       "generic_password":  "high",
       "generic_secret":    "medium",
       "misconfiguration":  "medium",
       "subdomain":         "low",
       "dns_record":        "info",
       "intel":             "info",
    }

    for f in findings:
        # Correlation: Compound Risk
        if has_github_secret and has_public_s3:
            is_github_cred = (f.source == "github" and f.type in credential_types)
            is_s3_pub = (f.source == "s3" and f.type == "misconfiguration")
            if is_github_cred or is_s3_pub:
                if "compound_risk" not in f.context["tags"]:
                    f.context["tags"].append("compound_risk")

        # Correlation: Lateral Movement Risk
        if subdomain_count > 1 and has_credentials:
            if f.type == "subdomain" or f.type in credential_types:
                if "lateral_movement_risk" not in f.context["tags"]:
                    f.context["tags"].append("lateral_movement_risk")

        # Correlation: Phishing Vector
        # Catch SPF or DMARC issues
        if f.type == "misconfiguration" and ("spf" in f.value.lower() or "dmarc" in f.value.lower()):
            if "phishing_vector" not in f.context["tags"]:
                f.context["tags"].append("phishing_vector")

        # Severity Tagging
        f.context["severity"] = severity_map.get(f.type, "info")

    return findings

if __name__ == "__main__":
    test_findings = [
        Finding(source="github", type="aws_access_key", value="AKIA...", raw_url="", confidence=0.95, context={}),
        Finding(source="s3", type="misconfiguration", value="Public Bucket", raw_url="", confidence=0.85, context={}),
        Finding(source="dns", type="misconfiguration", value="v=spf1 +all", raw_url="", confidence=0.9, context={})
    ]
    enriched = enrich(test_findings)
    for e in enriched:
        print(e.model_dump())
