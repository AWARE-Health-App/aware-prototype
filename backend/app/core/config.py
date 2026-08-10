"""
AWARE Health API — Application Configuration
=============================================
All configuration is driven by environment variables.
Pydantic BaseSettings automatically reads from the environment
(and from .env.local when python-dotenv is installed).

Local dev:   values come from docker-compose environment + .env.local
Production:  values come from AWS App Runner environment variables
"""

import json
from typing import Any
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Application settings loaded from environment variables.
    All fields have sensible defaults for local development.
    """

    # --- AWS / S3 ---
    aws_access_key_id: str = "test"          # Dummy value for LocalStack
    aws_secret_access_key: str = "test"      # Dummy value for LocalStack
    aws_default_region: str = "us-east-1"

    aws_endpoint_url: str | None = None
    """
    If set, boto3 routes ALL requests to this URL (LocalStack in local dev).
    Leave unset (or None) in production — boto3 will route to real AWS automatically.
    Set via: AWS_ENDPOINT_URL=http://localstack:4566 in docker-compose.
    """

    s3_bucket_name: str = "aware-health-forecasts-local"
    """Name of the S3 bucket containing forecast JSON files."""

    # --- CORS ---
    cors_origins: str | list[str] = ["http://localhost:5173"]
    """
    Allowed CORS origins. Can be set as JSON array or comma-separated string:
    CORS_ORIGINS=http://localhost:5173 or CORS_ORIGINS=["http://localhost:5173"]
    """

    @field_validator("cors_origins", mode="after")
    @classmethod
    def parse_cors_origins(cls, v: Any) -> list[str]:
        if isinstance(v, str):
            v_stripped = v.strip()
            if v_stripped.startswith("[") and v_stripped.endswith("]"):
                try:
                    res = json.loads(v_stripped)
                    if isinstance(res, list):
                        return [str(item) for item in res]
                except Exception:
                    pass
            return [origin.strip() for origin in v_stripped.split(",") if origin.strip()]
        return v if isinstance(v, list) else [str(v)]

    # --- Logging ---
    log_level: str = "info"
    """Python logging level: debug | info | warning | error"""

    model_config = SettingsConfigDict(
        env_file=".env.local",       # Loaded automatically in local dev
        env_file_encoding="utf-8",
        case_sensitive=False,        # AWS_ENDPOINT_URL → aws_endpoint_url
    )


# Singleton settings instance — import this everywhere
settings = Settings()
