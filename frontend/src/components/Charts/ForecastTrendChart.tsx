/**
 * AWARE Health Frontend — Forecast Trend Chart
 *
 * Renders a Plotly line chart for a given region's forecast series.
 *
 * ┌─────────────────────────────────────────────────────────────┐
 * │  PRIMARY DISPLAY RULE (enforced in this component):         │
 * │  Use `forecast_calibrated_median` as the primary trace.     │
 * │  DO NOT render forecast_mean or forecast_median — those     │
 * │  raw SSM outputs systematically overpredict in VN and TW.   │
 * └─────────────────────────────────────────────────────────────┘
 *
 * Traces rendered:
 *  1. Calibrated Median (solid teal line) — PRIMARY
 *  2. PI50 band (50% CI shaded fill)       — SECONDARY
 *  3. PI95 band (95% CI shaded fill)       — SECONDARY
 *  4. Actual Rate (dashed white)            — only when actual_rate is non-null
 */

import Plot from 'react-plotly.js'
import type { Data, Layout } from 'plotly.js'
import type { ForecastRecord } from '../../types/forecast'

interface ForecastTrendChartProps {
  /** Forecast records for a single region, sorted by horizon */
  records: ForecastRecord[]
  /** Human-readable region name for the chart title */
  regionName: string
  /** Country name */
  country: string
}

export default function ForecastTrendChart({
  records,
  regionName,
  country,
}: ForecastTrendChartProps) {
  if (records.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        No forecast data available.
      </div>
    )
  }

  // Sort records by horizon for correct x-axis ordering
  const sorted = [...records].sort((a, b) => a.horizon - b.horizon)

  // X-axis: target period start dates
  const xDates = sorted.map((r) => r.target_start)

  // ── PRIMARY TRACE: Calibrated Median ──────────────────────────────────
  const calibratedMedianTrace: Data = {
    x: xDates,
    y: sorted.map((r) => r.forecast_calibrated_median),
    type: 'scatter',
    mode: 'lines+markers',
    name: 'Calibrated Median (PI50 midpoint)',
    line: { color: '#14b8a6', width: 3 },          // Teal — distinctive primary
    marker: { color: '#14b8a6', size: 8 },
    hovertemplate: '<b>%{x}</b><br>Calibrated Median: %{y:.4f}<extra></extra>',
  }

  // ── PI95 BAND (render first so PI50 overlays it) ───────────────────────
  const pi95UpperTrace: Data = {
    x: xDates,
    y: sorted.map((r) => r.pi95_high),
    type: 'scatter',
    mode: 'lines',
    name: '95% CI upper',
    line: { color: 'transparent' },
    showlegend: false,
    hoverinfo: 'skip',
  }
  const pi95LowerTrace: Data = {
    x: xDates,
    y: sorted.map((r) => r.pi95_low),
    type: 'scatter',
    mode: 'lines',
    name: '95% Prediction Interval',
    fill: 'tonexty',
    fillcolor: 'rgba(20, 184, 166, 0.10)',          // Very light teal
    line: { color: 'transparent' },
    hoverinfo: 'skip',
  }

  // ── PI50 BAND ──────────────────────────────────────────────────────────
  const pi50UpperTrace: Data = {
    x: xDates,
    y: sorted.map((r) => r.pi50_high),
    type: 'scatter',
    mode: 'lines',
    name: '50% CI upper',
    line: { color: 'transparent' },
    showlegend: false,
    hoverinfo: 'skip',
  }
  const pi50LowerTrace: Data = {
    x: xDates,
    y: sorted.map((r) => r.pi50_low),
    type: 'scatter',
    mode: 'lines',
    name: '50% Prediction Interval',
    fill: 'tonexty',
    fillcolor: 'rgba(20, 184, 166, 0.22)',          // Stronger teal for PI50
    line: { color: 'transparent' },
    hoverinfo: 'skip',
  }

  // ── ACTUAL RATE (validation only — null in operational forecasts) ──────
  const hasActuals = sorted.some((r) => r.actual_rate !== null)
  const actualTrace: Data | null = hasActuals
    ? {
        x: xDates,
        y: sorted.map((r) => r.actual_rate),
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Actual Rate (test period)',
        line: { color: '#f59e0b', width: 2, dash: 'dash' },
        marker: { color: '#f59e0b', size: 6 },
        hovertemplate: '<b>%{x}</b><br>Actual: %{y:.4f}<extra></extra>',
      }
    : null

  const traces: Data[] = [
    pi95UpperTrace,
    pi95LowerTrace,
    pi50UpperTrace,
    pi50LowerTrace,
    calibratedMedianTrace,
    ...(actualTrace ? [actualTrace] : []),
  ]

  const layout: Partial<Layout> = {
    title: {
      text: `${regionName}, ${country} — Dengue Forecast`,
      font: { color: '#e2e8f0', size: 16, family: 'Inter, sans-serif' },
      x: 0.02,
    },
    paper_bgcolor: 'rgba(0,0,0,0)',   // Transparent — let CSS background show
    plot_bgcolor: 'rgba(17,29,61,0.6)',
    font: { color: '#94a3b8', family: 'Inter, sans-serif', size: 12 },
    xaxis: {
      title: { text: 'Target Period Start', font: { color: '#64748b' } },
      gridcolor: 'rgba(59,130,246,0.1)',
      linecolor: 'rgba(59,130,246,0.2)',
      tickfont: { color: '#64748b' },
    },
    yaxis: {
      title: { text: 'Incidence Rate (per 100k)', font: { color: '#64748b' } },
      gridcolor: 'rgba(59,130,246,0.1)',
      linecolor: 'rgba(59,130,246,0.2)',
      tickfont: { color: '#64748b' },
      rangemode: 'tozero',
    },
    legend: {
      bgcolor: 'rgba(13,21,41,0.8)',
      bordercolor: 'rgba(59,130,246,0.2)',
      borderwidth: 1,
      font: { color: '#94a3b8', size: 11 },
    },
    margin: { t: 50, r: 20, b: 50, l: 60 },
    hovermode: 'x unified',
    hoverlabel: {
      bgcolor: '#111d3d',
      bordercolor: '#3b82f6',
      font: { color: '#e2e8f0' },
    },
    annotations: [
      {
        text: 'Primary: forecast_calibrated_median | Shaded: PI50 & PI95 bands',
        showarrow: false,
        xref: 'paper', yref: 'paper',
        x: 0, y: -0.12,
        font: { size: 10, color: '#475569' },
      },
    ],
  }

  return (
    <Plot
      data={traces}
      layout={layout}
      config={{
        displayModeBar: true,
        modeBarButtonsToRemove: ['select2d', 'lasso2d', 'autoScale2d'],
        displaylogo: false,
        responsive: true,
      }}
      style={{ width: '100%', height: '100%' }}
      useResizeHandler
    />
  )
}
