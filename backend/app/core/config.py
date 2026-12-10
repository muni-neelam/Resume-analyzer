from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):

    APP_NAME: str = "Resume Analyzer"
    APP_ENV: str = "development"
    DEBUG: bool = True

    MONGODB_URL: str
    DATABASE_NAME: str = "resume_analyzer"

    GROQ_API_KEY: str
    GROQ_MODEL: str = "openai/gpt-oss-20b"

    FRONTEND_URL: str = "http://localhost:5173"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"
    )


settings = Settings()