import asyncio
import dns.asyncresolver
from typing import List
from models import Finding
from agents.base import BaseAgent

class DnsAgent(BaseAgent):
    async def scan(self, domain: str) -> list[Finding]:
        findings = []
        record_types = ['A', 'MX', 'NS', 'TXT', 'CNAME']
        
        resolver = dns.asyncresolver.Resolver()
        resolver.timeout = 5.0
        resolver.lifetime = 5.0
        
        # Look up standard records
        for record_type in record_types:
            try:
                answers = await resolver.resolve(domain, record_type)
                for rdata in answers:
                    val = rdata.to_text().strip('"')
                    
                    # Check for dangerously open SPF
                    if record_type == 'TXT' and "v=spf1" in val and "+all" in val:
                        findings.append(Finding(
                            source="dns",
                            type="misconfiguration",
                            value=f"Dangerously open SPF record: {val}",
                            raw_url=f"dns://{domain}/TXT",
                            confidence=0.95,
                            context={"record_type": "TXT", "value": val}
                        ))
                    # Check for suspicious MX providers
                    elif record_type == 'MX':
                        # Basic list of free email providers to demonstrate the logic
                        suspicious_providers = ["mailinator.com", "guerrillamail.com", "yopmail.com", "temp-mail.org"]
                        is_suspicious = any(provider in val.lower() for provider in suspicious_providers)
                        if is_suspicious:
                            findings.append(Finding(
                                source="dns",
                                type="misconfiguration",
                                value=f"Suspicious free/temporary MX provider: {val}",
                                raw_url=f"dns://{domain}/MX",
                                confidence=0.6,
                                context={"record_type": "MX", "value": val}
                            ))
                        else:
                            findings.append(Finding(
                                source="dns",
                                type="dns_record",
                                value=val,
                                raw_url=f"dns://{domain}/MX",
                                confidence=0.5,
                                context={"record_type": "MX", "value": val}
                            ))
                    else:
                        findings.append(Finding(
                            source="dns",
                            type="dns_record",
                            value=val,
                            raw_url=f"dns://{domain}/{record_type}",
                            confidence=0.5,
                            context={"record_type": record_type, "value": val}
                        ))
            except (dns.resolver.NoAnswer, dns.resolver.NXDOMAIN, dns.resolver.NoNameservers, dns.exception.Timeout):
                pass
            except Exception as e:
                print(f"DNS lookup error for {domain} ({record_type}): {e}")

        # Check for missing DMARC record
        try:
            dmarc_domain = f"_dmarc.{domain}"
            answers = await resolver.resolve(dmarc_domain, 'TXT')
            has_dmarc = False
            for rdata in answers:
                val = rdata.to_text().strip('"')
                if "v=DMARC1" in val:
                    has_dmarc = True
                    findings.append(Finding(
                        source="dns",
                        type="dns_record",
                        value=val,
                        raw_url=f"dns://{dmarc_domain}/TXT",
                        confidence=0.5,
                        context={"record_type": "TXT", "value": val}
                    ))
            
            if not has_dmarc:
                findings.append(Finding(
                    source="dns",
                    type="misconfiguration",
                    value="Missing DMARC record",
                    raw_url=f"dns://{dmarc_domain}/TXT",
                    confidence=0.85,
                    context={"record_type": "TXT", "value": "Missing"}
                ))
        except (dns.resolver.NoAnswer, dns.resolver.NXDOMAIN):
            findings.append(Finding(
                source="dns",
                type="misconfiguration",
                value="Missing DMARC record",
                raw_url=f"dns://_dmarc.{domain}/TXT",
                confidence=0.85,
                context={"record_type": "TXT", "value": "Missing"}
            ))
        except Exception as e:
            print(f"DMARC lookup error for _dmarc.{domain}: {e}")

        return findings

if __name__ == "__main__":
    import asyncio
    results = asyncio.run(DnsAgent().scan("tesla.com"))
    print(f"Found {len(results)} findings")
    for r in results[:5]:
        print(r.model_dump())
