"""
AWARE Health API — Pydantic Data Models (dssm-0.3.0-seascal)
=============================================================
These models are the single source of truth for the data contract
between the ML team's JSON output and the API response sent to the
React frontend.

CRITICAL NOTE on point estimates:
  Use `forecast_calibrated_median` (PI50 midpoint, bias-corrected) for
  ALL charts and display. Do NOT use `forecast_mean` or `forecast_median`
  — these are raw SSM outputs that systematically overpredict in
  Vietnam and Taiwan.

Schema version: dssm-0.3.0-seascal
"""

from __future__ import annotations
from datetime import date, datetime
from typing import Literal
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Enum-like types (using Literal for strict validation)
# ---------------------------------------------------------------------------

RiskCategory = Literal["low", "medium", "high"]
AlertLevel = Literal["None", "Watch", "Warning", "Emergency"]
AdminLevel = Literal["province", "district", "country", "county", "municipality"]
HorizonUnit = Literal["months", "weeks"]


# ---------------------------------------------------------------------------
# Core forecast record — one row from the ML model output
# ---------------------------------------------------------------------------

class ForecastRecord(BaseModel):
    """
    A single forecast record for one region at one horizon.
    One ForecastDocument contains a list of these.
    """

    # --- Identity ---
    forecast_id: str = Field(
        ...,
        description="Unique ID: {region_id}-{issue_date}-h{horizon}, e.g. VN-HNI-2014-09-01-h1",
    )
    country: str = Field(..., description="Country name, e.g. 'Vietnam'")
    region_id: str = Field(..., description="ISO-style region code, e.g. 'VN-HNI'")
    region_name: str = Field(..., description="Human-readable region name, e.g. 'Ha Noi'")
    admin_level: AdminLevel = Field(..., description="Administrative level of the region")

    # --- Temporal ---
    issue_date: date = Field(..., description="Date the forecast was issued")
    data_through: date = Field(..., description="Latest data date used in the model")
    horizon: int = Field(..., ge=1, description="Forecast horizon (number of horizon_units ahead)")
    horizon_unit: HorizonUnit
    target_start: date = Field(..., description="Start of the forecast target period")
    target_end: date = Field(..., description="End of the forecast target period")

    # --- Point Estimates ---
    forecast_mean: float = Field(
        ...,
        description=(
            "Raw SSM point estimate. May overpredict — use forecast_calibrated_median for display."
        ),
    )
    forecast_median: float = Field(
        ...,
        description="Raw SSM median. May overpredict — use forecast_calibrated_median for display.",
    )
    forecast_calibrated_median: float = Field(
        ...,
        description=(
            "PRIMARY DISPLAY FIELD. Midpoint of the PI50 interval. "
            "Calibration-adjusted point estimate correcting for model overprediction."
        ),
    )

    # --- Confidence Intervals ---
    pi50_low: float = Field(..., description="50% prediction interval lower bound")
    pi50_high: float = Field(..., description="50% prediction interval upper bound")
    pi95_low: float = Field(..., description="95% prediction interval lower bound")
    pi95_high: float = Field(..., description="95% prediction interval upper bound")

    # --- Risk Classification ---
    prob_low: float = Field(..., ge=0, le=1, description="Probability of low risk category")
    prob_medium: float = Field(..., ge=0, le=1, description="Probability of medium risk category")
    prob_high: float = Field(..., ge=0, le=1, description="Probability of high risk category")
    prob_exceed_high: float = Field(
        ..., ge=0, le=1, description="Probability of exceeding the high threshold"
    )
    risk_category: RiskCategory = Field(
        ..., description="Deterministic risk category based on calibrated median vs thresholds"
    )
    alert_level: AlertLevel = Field(
        ..., description="Alert level for healthcare providers: None | Watch | Warning | Emergency"
    )

    # --- Thresholds (region-specific historical baselines) ---
    threshold_low: float = Field(..., description="Historical lower threshold for risk classification")
    threshold_high: float = Field(..., description="Historical upper threshold for risk classification")

    # --- Signal ---
    trend_signal: str | None = Field(
        None,
        description="Optional trend signal string (null in most operational forecasts)",
    )

    # --- Actual (test period only) ---
    actual_rate: float | None = Field(
        None,
        description=(
            "Actual observed rate for validation. "
            "NULL in operational forecasts; populated only in test-period evaluation JSON."
        ),
    )

    # --- Provenance ---
    model_version: str = Field(..., description="ML model version, e.g. 'dssm-0.3.0-seascal'")
    calibration_method: str = Field(..., description="Calibration method identifier")
    pooling_level: str = Field(..., description="Pooling level used for calibration")
    generated_at: datetime = Field(..., description="Timestamp when this forecast was generated")


# ---------------------------------------------------------------------------
# Calibration coverage metadata
# ---------------------------------------------------------------------------

class CalibrationCoverage(BaseModel):
    """Achieved prediction interval coverage for a country in the validation period."""
    PI95_per_region: float = Field(..., ge=0, le=1)
    PI50_per_region: float = Field(..., ge=0, le=1)


class ForecastMetadata(BaseModel):
    """Top-level metadata block from the ML model output JSON."""
    description: str
    calibration_method: str
    model_version: str
    generated_at: datetime
    note: str | None = None
    calibration_coverage_achieved: dict[str, CalibrationCoverage] | None = None
    fields_note: dict[str, str] | None = None


# ---------------------------------------------------------------------------
# Top-level document
# ---------------------------------------------------------------------------

class ForecastDocument(BaseModel):
    """
    Top-level response model returned by GET /api/v1/forecasts/{country}/{issue_date}.
    Wraps metadata + the list of per-region, per-horizon forecast records.
    """
    metadata: ForecastMetadata
    forecasts: list[ForecastRecord]


# ---------------------------------------------------------------------------
# List endpoint response item
# ---------------------------------------------------------------------------

class ForecastListItem(BaseModel):
    """Lightweight item returned by GET /api/v1/forecasts (list endpoint)."""
    key: str = Field(..., description="S3 object key, e.g. forecasts/VN_2026-W31.json")
    country_prefix: str = Field(..., description="Country prefix extracted from filename, e.g. 'VN'")
    filename: str = Field(..., description="Bare filename, e.g. VN_2026-W31.json")
    size_bytes: int = Field(..., description="File size in bytes")
    last_modified: datetime = Field(..., description="S3 last-modified timestamp")
