"""
AWARE Health API — Forecast Service
======================================
Contains all business logic for fetching and parsing forecast
documents from S3.

This service layer sits between the API endpoints (thin HTTP layer)
and the infrastructure layer (S3 client). Keeping it separate makes
it easy to unit-test without spinning up Docker or hitting real AWS.
"""

import json
import logging
from datetime import datetime, timezone
from botocore.client import BaseClient
from botocore.exceptions import ClientError

from app.core.config import settings
from app.schemas.forecast import ForecastDocument, ForecastListItem

logger = logging.getLogger(__name__)

# S3 key prefix where forecast files are stored
FORECAST_PREFIX = "forecasts/"


class ForecastService:
    """
    Service class for reading forecast documents from S3.

    Forecast files follow the naming convention:
        forecasts/{COUNTRY_CODE}_{ISSUE_DATE}.json
    e.g.:
        forecasts/VN_2026-W31.json
        forecasts/TW_2026-W31.json
    """

    def __init__(self, s3_client: BaseClient) -> None:
        self._s3 = s3_client
        self._bucket = settings.s3_bucket_name

    async def list_forecasts(
        self,
        country_filter: str | None = None,
    ) -> list[ForecastListItem]:
        """
        List all forecast files in the S3 bucket.

        Args:
            country_filter: Optional country prefix (e.g. 'VN') to filter results.

        Returns:
            List of ForecastListItem objects with key, filename, and metadata.
        """
        try:
            # List objects under the forecasts/ prefix
            response = self._s3.list_objects_v2(
                Bucket=self._bucket,
                Prefix=FORECAST_PREFIX,
            )
        except ClientError as exc:
            logger.error("S3 list_objects_v2 failed: %s", exc)
            raise

        items: list[ForecastListItem] = []
        for obj in response.get("Contents", []):
            key: str = obj["Key"]
            filename = key.removeprefix(FORECAST_PREFIX)

            if not filename.endswith(".json"):
                continue  # Skip non-JSON keys

            # Extract country prefix from filename pattern: COUNTRY_DATEKEY.json
            country_prefix = filename.split("_")[0] if "_" in filename else filename

            # Apply optional country filter
            if country_filter and country_prefix.upper() != country_filter.upper():
                continue

            items.append(
                ForecastListItem(
                    key=key,
                    country_prefix=country_prefix,
                    filename=filename,
                    size_bytes=obj["Size"],
                    last_modified=obj["LastModified"],
                )
            )

        logger.info("list_forecasts returning %d items", len(items))
        return items

    async def get_forecast(
        self,
        country: str,
        issue_date: str,
    ) -> ForecastDocument | None:
        """
        Fetch and parse a specific forecast document from S3.

        The S3 key is constructed as: forecasts/{COUNTRY}_{issue_date}.json

        Args:
            country:    Country code (e.g. 'VN', 'TW') — case-insensitive.
            issue_date: Issue date string (e.g. '2026-W31', '2014-09-01').

        Returns:
            Parsed ForecastDocument, or None if the key does not exist.
        """
        key = f"{FORECAST_PREFIX}{country.upper()}_{issue_date}.json"
        logger.info("Fetching forecast from S3: bucket=%s, key=%s", self._bucket, key)

        try:
            response = self._s3.get_object(Bucket=self._bucket, Key=key)
            raw_bytes = response["Body"].read()
        except ClientError as exc:
            error_code = exc.response["Error"]["Code"]
            if error_code in ("NoSuchKey", "404"):
                logger.warning("Forecast not found: %s", key)
                return None
            logger.error("S3 get_object failed for key=%s: %s", key, exc)
            raise

        try:
            raw_json = json.loads(raw_bytes)
            # Parse and validate against Pydantic schema
            document = ForecastDocument.model_validate(raw_json)
        except Exception as exc:
            logger.error("Failed to parse forecast JSON for key=%s: %s", key, exc)
            raise

        return document
