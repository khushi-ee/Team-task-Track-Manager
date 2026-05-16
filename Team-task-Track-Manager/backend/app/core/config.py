"""
Centralized application configuration.
Loads everything from environment variables with sensible defaults
so the app stays portable across local / Railway / Docker.
"""
import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    # Mongo
    MONGO_URI: str = os.getenv("MONGO_URI", "mongodb://localhost:27017")
    DB_NAME: str = os.getenv("DB_NAME", "team_task_manager")

    # JWT
    JWT_SECRET: str = os.getenv("JWT_SECRET", "dev_secret_change_me")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_EXPIRE_MINUTES: int = int(os.getenv("JWT_EXPIRE_MINUTES", "10080"))  # 7 days

    # CORS
    CORS_ORIGINS: list[str] = [
        o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()
    ]

    # Server
    PORT: int = int(os.getenv("PORT", "8000"))


settings = Settings()
