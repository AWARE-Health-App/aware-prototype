"""
AWARE Health Forecasting Platform — FastAPI Application Entry Point
====================================================================
This module initialises the FastAPI app, configures CORS, registers
the v1 router, and exposes a liveness health-check endpoint.

BFF (Backend-for-Frontend) Pattern:
  - This service is a thin aggregation layer; it fetches forecast JSON
    from S3 (LocalStack locally, real AWS in production) and returns
    validated Pydantic models to the React frontend.
  - It does NOT contain business logic or ML code.
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.v1.router import v1_router

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=settings.log_level.upper(),
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Lifespan: startup / shutdown hooks
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Run startup tasks before serving requests, and cleanup on shutdown."""
    logger.info("Starting AWARE Health API (model schema: dssm-0.3.0-seascal)")
    logger.info("S3 bucket: %s | Endpoint: %s", settings.s3_bucket_name, settings.aws_endpoint_url or "real-AWS")
    yield
    logger.info("AWARE Health API shutting down.")


# ---------------------------------------------------------------------------
# App initialisation
# ---------------------------------------------------------------------------
app = FastAPI(
    title="AWARE Health Forecasting API",
    description=(
        "Backend-for-Frontend (BFF) serving calibrated disease forecasts "
        "from S3 to the AWARE Health React dashboard. "
        "Schema version: dssm-0.3.0-seascal."
    ),
    version="0.1.0",
    docs_url="/docs",      # Swagger UI
    redoc_url="/redoc",    # ReDoc UI
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS Middleware
# Allow the Vite dev server origin in local dev; restrict in production.
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,  # e.g. ["http://localhost:5173"]
    allow_credentials=True,
    allow_methods=["GET", "OPTIONS"],      # BFF is read-only for prototype
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(v1_router, prefix="/api/v1")


# ---------------------------------------------------------------------------
# Health Check
# ---------------------------------------------------------------------------
@app.get("/health", tags=["System"], summary="Liveness probe")
async def health_check() -> dict:
    """
    Simple liveness endpoint.
    Returns 200 OK when the API is running.
    Used by Docker HEALTHCHECK and AWS App Runner in production.
    """
    return {"status": "ok", "service": "aware-health-api", "version": "0.1.0"}
