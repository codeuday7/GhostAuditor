from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import declarative_base
from sqlalchemy import Column, String, Float, DateTime, select
from datetime import datetime
from config import settings
from models import ScanResult

engine = create_async_engine(settings.database_url, echo=False)
AsyncSessionLocal = async_sessionmaker(
    bind=engine, class_=AsyncSession, expire_on_commit=False
)

Base = declarative_base()

class ScanRecord(Base):
    __tablename__ = "scans"
    scan_id = Column(String, primary_key=True, index=True)
    domain = Column(String, index=True)
    risk_score = Column(Float)
    created_at = Column(DateTime)
    data = Column(String)  # Storing full JSON as string for sqlite compatibility

class User(Base):
    __tablename__ = "users"
    username = Column(String, primary_key=True, index=True)
    password_hash = Column(String)

class VerifiedDomain(Base):
    __tablename__ = "verified_domains"
    domain = Column(String, primary_key=True, index=True)
    verification_method = Column(String)
    verified_at = Column(DateTime, default=datetime.utcnow)
    user_id = Column(String, index=True)

async def get_db():
    async with AsyncSessionLocal() as session:
        yield session

async def save_scan(result: ScanResult):
    async with AsyncSessionLocal() as session:
        record = ScanRecord(
            scan_id=result.scan_id,
            domain=result.domain,
            risk_score=result.risk_score,
            created_at=result.created_at,
            data=result.model_dump_json()
        )
        session.add(record)
        await session.commit()

async def get_scan(scan_id: str) -> ScanResult | None:
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(ScanRecord).where(ScanRecord.scan_id == scan_id))
        record = result.scalar_one_or_none()
        if record:
            return ScanResult.model_validate_json(record.data)
        return None

async def list_scans() -> list[ScanResult]:
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(ScanRecord).order_by(ScanRecord.created_at.desc()).limit(20))
        records = result.scalars().all()
        return [ScanResult.model_validate_json(r.data) for r in records]

async def create_user(username: str, password_hash: str):
    async with AsyncSessionLocal() as session:
        user = User(username=username, password_hash=password_hash)
        session.add(user)
        try:
            await session.commit()
            return user
        except Exception:
            await session.rollback()
            return None

async def get_user_by_username(username: str) -> User | None:
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(User).where(User.username == username))
        return result.scalar_one_or_none()

async def add_verified_domain(domain: str, verification_method: str, user_id: str):
    async with AsyncSessionLocal() as session:
        result = await session.execute(
            select(VerifiedDomain).where(VerifiedDomain.domain == domain)
        )
        existing = result.scalar_one_or_none()

        if existing:
            existing.verification_method = verification_method
            existing.user_id = user_id
            existing.verified_at = datetime.utcnow()
        else:
            record = VerifiedDomain(
                domain=domain,
                verification_method=verification_method,
                user_id=user_id,
                verified_at=datetime.utcnow()
            )
            session.add(record)

        await session.commit()

async def get_verified_domain_by_name(domain: str) -> VerifiedDomain | None:
    async with AsyncSessionLocal() as session:
        result = await session.execute(select(VerifiedDomain).where(VerifiedDomain.domain == domain))
        return result.scalar_one_or_none()
