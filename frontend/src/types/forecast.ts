/**
 * AWARE Health Frontend — TypeScript Types
 *
 * These types mirror the backend Pydantic schemas (dssm-0.3.0-seascal).
 * They are the single source of truth for the frontend data contract.
 *
 * IMPORTANT: Always use `forecastCalibratedMedian` (camelCase) for chart
 * primary traces — NOT forecastMean or forecastMedian (raw SSM outputs).
 */

export type RiskCategory = 'low' | 'medium' | 'high'
export type AlertLevel = 'None' | 'Watch' | 'Warning' | 'Emergency'
export type AdminLevel = 'province' | 'district' | 'country'
export type HorizonUnit = 'months' | 'weeks'

/** A single forecast record: one region, one horizon. */
export interface ForecastRecord {
  forecast_id: string
  country: string
  region_id: string
  region_name: string
  admin_level: AdminLevel
  issue_date: string
  data_through: string
  horizon: number
  horizon_unit: HorizonUnit
  target_start: string
  target_end: string

  // Point estimates
  forecast_mean: number      // Raw SSM — DO NOT USE for display
  forecast_median: number    // Raw SSM — DO NOT USE for display
  forecast_calibrated_median: number  // PRIMARY DISPLAY FIELD

  // Confidence intervals
  pi50_low: number
  pi50_high: number
  pi95_low: number
  pi95_high: number

  // Risk classification
  prob_low: number
  prob_medium: number
  prob_high: number
  prob_exceed_high: number
  risk_category: RiskCategory
  alert_level: AlertLevel

  // Thresholds
  threshold_low: number
  threshold_high: number

  // Optional fields
  trend_signal: string | null
  actual_rate: number | null  // Only in test-period evaluation JSON

  // Provenance
  model_version: string
  calibration_method: string
  pooling_level: string
  generated_at: string
}

export interface CalibrationCoverage {
  PI95_per_region: number
  PI50_per_region: number
}

export interface ForecastMetadata {
  description: string
  calibration_method: string
  model_version: string
  generated_at: string
  note?: string
  calibration_coverage_achieved?: Record<string, CalibrationCoverage>
  fields_note?: Record<string, string>
}

/** Full forecast document returned by GET /api/v1/forecasts/{country}/{issue_date} */
export interface ForecastDocument {
  metadata: ForecastMetadata
  forecasts: ForecastRecord[]
}

/** Lightweight item from GET /api/v1/forecasts list endpoint */
export interface ForecastListItem {
  key: string
  country_prefix: string
  filename: string
  size_bytes: number
  last_modified: string
}

/** Region marker data for the Leaflet map */
export interface RegionMarker {
  code: string          // e.g. 'VN'
  name: string          // e.g. 'Vietnam'
  lat: number
  lng: number
  defaultIssueDate: string  // e.g. '2026-W31'
}
