import re
import json
from models import Finding

API_KEY_PATTERNS = {
    "aws_access_key":    r"AKIA[0-9A-Z]{16}",
    "aws_secret_key":    r"[0-9a-zA-Z/+]{40}",
    "github_token":      r"ghp_[a-zA-Z0-9]{36}",
    "stripe_key":        r"sk_live_[0-9a-zA-Z]{24}",
    "google_api_key":    r"AIza[0-9A-Za-z\-_]{35}",
    "slack_token":       r"xox[baprs]-[0-9a-zA-Z]{10,48}",
    "private_key_block": r"-----BEGIN (RSA |EC )?PRIVATE KEY-----",
    "generic_password":  r"(?i)(password|passwd|pwd)\s*[:=]\s*\S{8,}",
    "generic_secret":    r"(?i)(secret|api_key|apikey|token)\s*[:=]\s*\S{8,}",
}

EMAIL_PATTERN = r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}"

def detect(findings: list[Finding]) -> list[Finding]:
    compiled_patterns = {name: re.compile(pattern) for name, pattern in API_KEY_PATTERNS.items()}
    email_regex = re.compile(EMAIL_PATTERN)
    
    for finding in findings:
        matched = False
        # Combine value and context to scan both simultaneously
        content_to_scan = finding.value + " " + json.dumps(finding.context)
        
        for name, pattern_regex in compiled_patterns.items():
            match = pattern_regex.search(content_to_scan)
            
            if match:
                finding.type = name
                
                # Boost confidence based on specific vs generic patterns
                if name in ["generic_password", "generic_secret"]:
                    finding.confidence = 0.75
                else:
                    finding.confidence = 0.95
                    
                finding.context["pattern_matched"] = name
                
                matched_str = match.group(0)
                finding.context["match"] = matched_str[:20] + "..." if len(matched_str) > 20 else matched_str
                
                matched = True
                break
                
        # If no specific API keys matched, check for email
        if not matched:
            match = email_regex.search(content_to_scan)
            if match:
                matched_str = match.group(0)
                local_part = matched_str.split("@")[0].lower()
                
                # Ignore common/public emails
                if local_part in ["support", "info", "contact"]:
                    continue
                    
                finding.type = "email"
                finding.confidence = 0.85
                finding.context["pattern_matched"] = "email"
                finding.context["match"] = matched_str[:20] + "..." if len(matched_str) > 20 else matched_str
        
        # Boost confidence if keywords exist near match
        boost_keywords = ["password", "secret", "api_key", "token"]
        if any(kw in content_to_scan.lower() for kw in boost_keywords):
            finding.confidence = min(0.99, finding.confidence + 0.15)
            
    return findings

def get_detection_summary(findings: list[Finding]) -> dict:
    count_by_type = {}
    total_confidence = 0.0
    high_confidence_count = 0
    
    for f in findings:
        count_by_type[f.type] = count_by_type.get(f.type, 0) + 1
        total_confidence += f.confidence
        if f.confidence > 0.8:
            high_confidence_count += 1
            
    avg_confidence = total_confidence / len(findings) if findings else 0.0
    
    return {
        "count_by_type": count_by_type,
        "average_confidence": round(avg_confidence, 2),
        "high_confidence_count": high_confidence_count
    }

if __name__ == "__main__":
    from models import Finding
    
    # Create a fake finding to test the engine
    test_finding = Finding(
        source='github', 
        type='raw_content',
        value='AWS_SECRET_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
        raw_url='https://github.com/test', 
        confidence=0.5, 
        context={}
    )
    
    # Run detection
    results = detect([test_finding])
    
    # Print result - should show type="aws_secret_key" and confidence=0.95
    print(results[0].model_dump())

