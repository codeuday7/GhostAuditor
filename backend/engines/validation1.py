import re
from typing import List, Dict
from models import Finding

def validate_findings(findings: list[Finding]) -> list[Finding]:
    source_weights = {
        "github": 1.0,
        "crtsh": 0.95,
        "dns": 0.9,
        "s3": 0.85,
    }
    
    exclusion_list = ["example", "test", "placeholder", "your_password", "xxxx", "dummy"]
    
    validated = []
    
    for finding in findings:
        # 1. CONFIDENCE THRESHOLD
        if finding.confidence < 0.5:
            continue
            
        # 2. SOURCE RELIABILITY MULTIPLIER
        weight = source_weights.get(finding.source, 1.0)
        finding.confidence *= weight
        
        # Github Docs/Readme penalty
        if finding.source == "github" and ("readme" in finding.raw_url.lower() or "docs" in finding.raw_url.lower()):
            finding.confidence -= 0.2
        
        # Re-apply threshold
        if finding.confidence < 0.5:
            continue
            
        # Assign strict label based on new threshold
        finding.context["confidence_label"] = "high" if finding.confidence > 0.8 else "medium"
            
        # 3. CONTEXT VALIDATION
        lower_val = finding.value.lower()
        is_valid = True
        validation_note = ""
        
        if finding.type == "aws_access_key":
            if not re.search(r"AKIA[0-9A-Z]{16}", finding.value):
                is_valid = False
            else:
                validation_note = "Valid AWS access key pattern"
        elif finding.type in ["generic_password", "generic_secret"]:
            if len(finding.value) <= 8:
                is_valid = False
            elif any(ex_word in lower_val for ex_word in exclusion_list):
                is_valid = False
            else:
                validation_note = "Valid length and no apparent placeholders"
        elif finding.type in ["subdomain", "dns_record", "misconfiguration"]:
            validation_note = f"Passed {finding.type} without checks"
        else:
            validation_note = "Passed default validation check"
            
        if not is_valid:
            continue
            
        # Add flags to context
        finding.context["validation_passed"] = True
        finding.context["validation_note"] = validation_note
        validated.append(finding)
        
    # 4. DEDUPLICATION
    dedup_map = {}
    for finding in validated:
        key = (finding.source, finding.type, finding.value)
        if key not in dedup_map:
            dedup_map[key] = finding
        else:
            if finding.confidence > dedup_map[key].confidence:
                dedup_map[key] = finding
                
    return list(dedup_map.values())
    
def get_validation_summary(before: list[Finding], after: list[Finding]) -> dict:
    total_before = len(before)
    total_after = len(after)
    removed_count = total_before - total_after
    
    removal_rate = 0.0
    if total_before > 0:
        removal_rate = removed_count / total_before
        
    return {
        "total_before": total_before,
        "total_after": total_after,
        "removed_count": removed_count,
        "removal_rate": round(removal_rate, 2)
    }

if __name__ == "__main__":
    from models import Finding
    
    f1 = Finding(source="github", type="generic_password", value="MySecretPassword", raw_url="", confidence=0.8, context={})
    f2 = Finding(source="github", type="generic_password", value="test_password", raw_url="", confidence=0.8, context={})
    f3 = Finding(source="s3", type="misconfiguration", value="Public Bucket", raw_url="", confidence=0.3, context={}) # drops < 0.4
    f4 = Finding(source="github", type="generic_password", value="MySecretPassword", raw_url="", confidence=0.9, context={}) # Duplicate but higher confidence
    
    before = [f1, f2, f3, f4]
    after = validate_findings(before)
    
    for f in after:
        print(f.model_dump())
        
    print(get_validation_summary(before, after))
