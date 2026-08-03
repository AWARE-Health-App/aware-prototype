"""
AWARE Health API — Forecast Endpoints
======================================
Routes:
  GET /api/v1/forecasts
      → List available forecast keys in S3 (region + issue_date combos)

  GET /api/v1/forecasts/{country}/{issue_date}
      → Fetch and return a specific forecast document from S3

All responses are validated against the dssm-0.3.0-seascal Pydantic schema.
"""

import logging
from fastapi import APIRouter, HTTPException, Query
from app.schemas.forecast import ForecastDocument, ForecastListItem
from app.services.forecast_service import ForecastService
from app.infrastructure.s3_client import get_s3_client

logger = logging.getLogger(__name__)
router = APIRouter()


def get_forecast_service() -> ForecastService:
    """Dependency factory — creates a ForecastService with a fresh S3 client."""
    return ForecastService(s3_client=get_s3_client())


@router.get(
    "",
    response_model=list[ForecastListItem],
    summary="List available forecast keys",
    description=(
        "Returns a list of available forecast file keys stored in S3. "
        "Each item contains the country code and issue date, which can be "
        "used to fetch the full forecast document."
    ),
)
async def list_forecasts(
    country: str | None = Query(None, description="Filter by country code (e.g. VN, TW)"),
) -> list[ForecastListItem]:
    """List all available forecast documents in the S3 bucket."""
    logger.info("list_forecasts called | country_filter=%s", country)
    service = get_forecast_service()
    try:
        items = await service.list_forecasts(country_filter=country)
        return items
    except Exception as exc:
        logger.error("Failed to list forecasts: %s", exc)
        raise HTTPException(status_code=503, detail="Could not reach forecast store.") from exc


@router.get(
    "/{country}/{issue_date}",
    response_model=ForecastDocument,
    summary="Get forecast document",
    description=(
        "Fetches the full forecast document for a given country and issue date. "
        "The response schema follows dssm-0.3.0-seascal. "
        "Use `forecast_calibrated_median` as the primary point estimate — "
        "NOT `forecast_mean` or `forecast_median` (raw SSM values, may overpredict)."
    ),
)
async def get_forecast(
    country: str,
    issue_date: str,
) -> ForecastDocument:
    """
    Fetch a specific forecast document from S3.

    Args:
        country:    Country code, e.g. 'VN', 'TW'
        issue_date: ISO date string, e.g. '2026-W31' or '2014-09-01'
    """
    logger.info("get_forecast called | country=%s | issue_date=%s", country, issue_date)
    service = get_forecast_service()
    doc = await service.get_forecast(country=country.upper(), issue_date=issue_date)
    if doc is None:
        raise HTTPException(
            status_code=404,
            detail=f"Forecast not found: country={country}, issue_date={issue_date}",
        )
    return doc
