from typing import List
from models import Finding, Prediction

def predict(findings: list[Finding]) -> list[Prediction]:
    predictions = []

    def calc_prob(base, evidence_findings):
        if not evidence_findings: return 0.0
        prob = base + (len(evidence_findings) * 0.1)
        for f in evidence_findings:
            sev = f.context.get("severity", "info")
            if sev == "critical": prob += 0.4
            elif sev == "high": prob += 0.3
            elif sev == "medium": prob += 0.2
        return min(0.99, prob)

    # RULE 1: Data breach risk
    rule1_findings = [f for f in findings if f.context.get("severity") in ["critical", "high"]]
    if rule1_findings:
        prob = calc_prob(0.3, rule1_findings)
        if prob >= 0.5:
            predictions.append(Prediction(
                threat="Potential data breach via exposed credentials",
                probability=prob,
                evidence=[f.value[:50] for f in rule1_findings],
                confidence=0.85
            ))
            
    # RULE 2: Account takeover
    account_takeover_types = {"github_token", "slack_token", "google_api_key"}
    rule2_findings = [f for f in findings if f.type in account_takeover_types]
    if rule2_findings:
        prob = calc_prob(0.4, rule2_findings)
        if prob >= 0.5:
            predictions.append(Prediction(
                threat="Account takeover via stolen service tokens",
                probability=prob,
                evidence=[f.value[:50] for f in rule2_findings],
                confidence=0.9
            ))
            
    # RULE 3: Phishing attack surface
    rule3_findings = [f for f in findings if f.type == "misconfiguration" and "phishing_vector" in f.context.get("tags", [])]
    if rule3_findings:
        prob = calc_prob(0.2, rule3_findings)
        if prob >= 0.5:
            predictions.append(Prediction(
                threat="Domain spoofing / phishing attack enabled by SPF misconfiguration",
                probability=prob,
                evidence=[f.value[:50] for f in rule3_findings],
                confidence=0.85
            ))
            
    # RULE 4: Cloud infrastructure exposure
    rule4_findings = [f for f in findings if (f.source == "s3" and f.type == "misconfiguration") or f.type in ["aws_access_key", "aws_secret_key"]]
    if rule4_findings:
        prob = calc_prob(0.3, rule4_findings)
        if prob >= 0.5:
            predictions.append(Prediction(
                threat="Cloud infrastructure exposure and data exfiltration risk",
                probability=prob,
                evidence=[f.value[:50] for f in rule4_findings],
                confidence=0.9
            ))

    return predictions

if __name__ == "__main__":
    from models import Finding
    
    test_findings = [
        Finding(source="github", type="aws_access_key", value="AKIA...", raw_url="", confidence=0.95, context={"severity": "critical"}),
        Finding(source="s3", type="misconfiguration", value="Public Bucket", raw_url="", confidence=0.85, context={"severity": "medium"}),
        Finding(source="dns", type="misconfiguration", value="v=spf1 +all", raw_url="", confidence=0.9, context={"severity": "medium", "tags": ["phishing_vector"]})
    ]
    
    preds = predict(test_findings)
    for p in preds:
        print(p.model_dump())
