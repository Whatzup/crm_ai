from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "crm-tool"
    app_env: str = "local"
    database_url: str = "postgresql+psycopg://crm_user:crm_password@localhost:5433/crm"
    jwt_secret_key: str = "change-me-in-env"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60
    allowed_origins: str = "http://localhost:5173"
    seed_admin_email: str = "admin@crm.local"
    seed_admin_password: str = "admin123"
    seed_manager_email: str = "manager@crm.local"
    seed_manager_password: str = "manager123"
    seed_viewer_email: str = "viewer@crm.local"
    seed_viewer_password: str = "viewer123"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings = Settings()

