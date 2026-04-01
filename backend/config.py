from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    github_token: str | None = None
    openrouter_api_key: str | None = None
    database_url: str = "sqlite+aiosqlite:///./ghostauditor.db"
    
    jwt_secret_key: str
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60

    shodan_api_key: str | None = None
    securitytrails_api_key: str | None = None
    virustotal_api_key: str | None = None

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8"
    )

settings = Settings()
