from abc import ABC, abstractmethod
from typing import Optional
import httpx
from models import Finding

class BaseAgent(ABC):
    @abstractmethod
    async def scan(self, domain: str) -> list[Finding]:
        pass

    async def _safe_request(self, url: str, headers: dict = None) -> Optional[httpx.Response]:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(url, headers=headers)
                return response
        except Exception as e:
            print(f"Error making request to {url}: {e}")
            return None
