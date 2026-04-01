import re

def mask_value(value: str, finding_type: str = "", is_verified: bool = False) -> str:
    """Mask sensitive values for safe display. E.g. AKIA****1234"""
    # Verified domain owners (or demo bypass) see raw, unmasked data
    if is_verified:
        return value
    if not value or len(value) < 6:
        return value
    
    # AWS keys
    if finding_type in ["aws_access_key", "aws_secret_key"] or value.startswith("AKIA"):
        return value[:4] + "****" + value[-4:] if len(value) > 8 else value[:2] + "****"
    
    # Tokens with prefixes
    if finding_type == "github_token" or value.startswith("ghp_"):
        return value[:4] + "****" + value[-4:] if len(value) > 8 else value[:2] + "****"
    
    if finding_type == "stripe_key" or value.startswith("sk_live_"):
        return value[:8] + "****" + value[-4:] if len(value) > 12 else value[:4] + "****"
    
    if finding_type == "google_api_key" or value.startswith("AIza"):
        return value[:4] + "****" + value[-4:] if len(value) > 8 else value[:2] + "****"
    
    if finding_type == "slack_token" or value.startswith("xox"):
        return value[:4] + "****" + value[-4:] if len(value) > 8 else value[:2] + "****"
    
    # Generic passwords/secrets with key=value pattern
    kv_match = re.match(r'^(.+?[:=]\s*)', value)
    if kv_match and finding_type in ["generic_password", "generic_secret"]:
        prefix = kv_match.group(1)
        secret_part = value[len(prefix):]
        if len(secret_part) > 4:
            return prefix + secret_part[:2] + "****" + secret_part[-2:]
        return prefix + "****"
    
    # Private keys
    if finding_type == "private_key_block":
        return "-----BEGIN PRIVATE KEY----- [REDACTED]"
    
    # Email redaction
    if finding_type == "email" and "@" in value:
        local, domain = value.split("@", 1)
        if len(local) > 2:
            return local[0] + "****" + local[-1] + "@" + domain
        return "****@" + domain
    
    # Default: mask middle
    if len(value) > 8:
        return value[:3] + "****" + value[-3:]
    return value[:2] + "****"

def get_confidence_label(confidence: float) -> str:
    """Convert numeric confidence to human-readable label."""
    if confidence >= 0.8:
        return "high"
    elif confidence >= 0.5:
        return "medium"
    else:
        return "low"

if __name__ == "__main__":
    print(mask_value("AKIAIOSFODNN7EXAMPLE", "aws_access_key"))
    print(mask_value("ghp_abc123def456ghi789jkl012mno345pqr678", "github_token"))
    print(mask_value("password=MySuperSecretPass123", "generic_password"))
    print(mask_value("user@example.com", "email"))
    print(get_confidence_label(0.95))
    print(get_confidence_label(0.6))
    print(get_confidence_label(0.3))
