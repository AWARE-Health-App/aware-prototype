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
            items: list[ForecastListItem] = []
            for obj in response.get("Contents", []):
                key: str = obj["Key"]
                filename = key.removeprefix(FORECAST_PREFIX)

                if not filename.endswith(".json"):
                    continue  # Skip non-JSON keys

                country_prefix = filename.split("_")[0] if "_" in filename else filename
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
            logger.info("list_forecasts returning %d items from S3", len(items))
            return items
        except Exception as exc:
            logger.warning("S3 list_objects_v2 failed (%s), falling back to local filesystem", exc)
            return await self._list_forecasts_local(country_filter)

    async def _list_forecasts_local(
        self, country_filter: str | None = None
    ) -> list[ForecastListItem]:
        from pathlib import Path
        # Look for data/forecasts directory relative to current working directory or backend root
        possible_paths = [
            Path("data/forecasts"),
            Path("../data/forecasts"),
            Path(__file__).resolve().parents[3] / "data" / "forecasts",
        ]
        data_dir = next((p for p in possible_paths if p.is_dir()), None)
        if not data_dir:
            logger.error("Local data directory not found in possible paths: %s", possible_paths)
            return []

        items: list[ForecastListItem] = []
        for p in data_dir.glob("*.json"):
            filename = p.name
            country_prefix = filename.split("_")[0] if "_" in filename else filename
            if country_filter and country_prefix.upper() != country_filter.upper():
                continue

            stat = p.stat()
            mtime = datetime.fromtimestamp(stat.st_mtime, tz=timezone.utc)
            items.append(
                ForecastListItem(
                    key=f"{FORECAST_PREFIX}{filename}",
                    country_prefix=country_prefix,
                    filename=filename,
                    size_bytes=stat.st_size,
                    last_modified=mtime,
                )
            )
        logger.info("list_forecasts returning %d items from local filesystem (%s)", len(items), data_dir)
        return items

    async def get_forecast(
        self,
        country: str,
        issue_date: str,
    ) -> ForecastDocument | None:
        """
        Fetch and parse a specific forecast document from S3 or local filesystem.
        """
        key = f"{FORECAST_PREFIX}{country.upper()}_{issue_date}.json"
        logger.info("Fetching forecast: bucket=%s, key=%s", self._bucket, key)

        try:
            response = self._s3.get_object(Bucket=self._bucket, Key=key)
            raw_bytes = response["Body"].read()
            raw_json = json.loads(raw_bytes)
            return ForecastDocument.model_validate(raw_json)
        except ClientError as exc:
            error_code = exc.response["Error"]["Code"]
            if error_code in ("NoSuchKey", "404"):
                logger.warning("Forecast not found in S3: %s", key)
                return await self._get_forecast_local(country, issue_date)
            logger.warning("S3 error (%s), attempting local fallback", exc)
            return await self._get_forecast_local(country, issue_date)
        except Exception as exc:
            logger.warning("S3 connection error (%s), attempting local fallback", exc)
            return await self._get_forecast_local(country, issue_date)

    async def _get_forecast_local(
        self, country: str, issue_date: str
    ) -> ForecastDocument | None:
        from pathlib import Path
        filename = f"{country.upper()}_{issue_date}.json"
        possible_paths = [
            Path("data/forecasts") / filename,
            Path("../data/forecasts") / filename,
            Path(__file__).resolve().parents[3] / "data" / "forecasts" / filename,
        ]
        target_file = next((p for p in possible_paths if p.is_file()), None)
        if not target_file:
            logger.warning("Local forecast file not found: %s", filename)
            return None

        try:
            raw_text = target_file.read_text(encoding="utf-8")
            raw_json = json.loads(raw_text)
            return ForecastDocument.model_validate(raw_json)
        except Exception as exc:
            logger.error("Failed to parse local forecast file %s: %s", target_file, exc)
            raise
