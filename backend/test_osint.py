import asyncio
import os
import sys

from orchestrator import run_all_agents
from engines.logger import pipeline_log

async def test():
    print("Testing real OSINT engine on 'cisco.com'...")
    try:
        osint_data, findings = await run_all_agents("cisco.com")
        print(f"Success! Fetched {len(findings)} mapped findings.")
        print(f"OSINT Details Dump: {osint_data}")
    except Exception as e:
        print(f"Failed: {e}")

if __name__ == "__main__":
    asyncio.run(test())
