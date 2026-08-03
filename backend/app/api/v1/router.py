"""
AWARE Health API — v1 Router Aggregator
========================================
All v1 API endpoint routers are registered here and mounted
under the /api/v1 prefix in main.py.
"""

from fastapi import APIRouter
from app.api.v1.endpoints.forecasts import router as forecasts_router

v1_router = APIRouter()

# Register feature routers
v1_router.include_router(
    forecasts_router,
    prefix="/forecasts",
    tags=["Forecasts"],
)
