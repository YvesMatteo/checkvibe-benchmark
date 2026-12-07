from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    DATABASE_URL: str = "postgresql+psycopg://petclinic:petclinic@localhost:5432/petclinic"
    SECRET_KEY: str = "petclinic-super-secret-key-2024"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7
    DEBUG: bool = True
    FRONTEND_URL: str = "http://localhost:5173"
    UPLOAD_DIR: str = "/app/uploads"
    COOKIE_SECURE: bool = True


settings = Settings()
