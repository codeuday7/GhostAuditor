import asyncio
from fastapi.testclient import TestClient
from main import app
from database import engine, Base

client = TestClient(app)

async def setup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

asyncio.run(setup())

def test_flow():
    # 1. Register
    response = client.post("/api/auth/register", json={"username": "testuser", "password": "password123"})
    print("Register:", response.status_code, response.json())
    
    # 2. Login
    response = client.post("/api/auth/login", data={"username": "testuser", "password": "password123"})
    print("Login:", response.status_code)
    token = response.json().get("access_token")
    headers = {"Authorization": f"Bearer {token}"}
    
    # 3. Request Verification
    response = client.post("/api/verify/start", json={"domain": "example.com", "method": "email", "email": "admin@example.com"}, headers=headers)
    print("Verify Start:", response.status_code, response.json())
    code = response.json().get("demo_code")
    
    # # 4. Confirm Verification
    response = client.post("/api/verify/confirm-email", json={"domain": "example.com", "email": "admin@example.com", "code": code}, headers=headers)
    print("Verify Confirm:", response.status_code, response.json())
    
    # # 5. Run a scan request
    response = client.post("/api/scan", json={"domain": "example.com"}, headers=headers)
    print("Scan Response Code:", response.status_code)

if __name__ == "__main__":
    test_flow()
