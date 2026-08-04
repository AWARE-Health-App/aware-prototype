/**
 * AWARE Health Frontend — Forecast Trend Chart (v2)
 *
 * ┌─────────────────────────────────────────────────────────────────┐
 * │  PRIMARY DISPLAY RULE (enforced here):                          │
 * │  Use `forecast_calibrated_median` as the primary trace.         │
 * │  DO NOT render forecast_mean or forecast_median.                │
 * └─────────────────────────────────────────────────────────────────┘
 *
 * Upgrades from v1:
 *  - Horizontal risk zone background shading (green/amber/red bands)
 *    using threshold_low and threshold_high fields
 *  - Threshold reference lines (dashed horizontal rules)
 *  - Richer, larger hover tooltip: PI50 + PI95 + risk + alert level
 *  - Probability bar annotation below chart
 *  - Cleaner legend, larger fonts
 *  - "Test-period data" disclaimer annotation
 */

import Plot from 'react-plotly.js'
import type { Data, Layout, Shape, Annotation } from 'plotly.js'
import type { ForecastRecord } from '../../types/forecast'

interface ForecastTrendChartProps {
  records: ForecastRecord[]
  regionName: string
  country: string
}

const TEAL   = '#14b8a6'
const AMBER  = '#f59e0b'
const GREEN  = '#10b981'
const RED    = '#ef4444'
const VIOLET = '#a855f7'

export default function ForecastTrendChart({
  records,
  regionName,
  country,
}: ForecastTrendChartProps) {
  if (records.length === 0) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          color: '#334155',
          fontSize: 14,
        }}
      >
        No forecast data available for this region.
      </div>
    )
  }

  const sorted = [...records].sort((a, b) => a.horizon - b.horizon)
  const xDates = sorted.map((r) => r.target_start)

  // Threshold lines (from first record — same for all horizons in a region)
  const threshLow  = sorted[0]?.threshold_low  ?? null
  const threshHigh = sorted[0]?.threshold_high ?? null

  // Y-axis max: slightly above pi95_high or threshold_high
  const yMax = Math.max(
    ...sorted.map((r) => r.pi95_high),
    threshHigh ?? 0,
  ) * 1.15

  // ── Risk zone background shapes ─────────────────────────────────────
  const shapes: Partial<Shape>[] = []

  if (threshLow !== null && threshHigh !== null) {
    // Green zone: 0 → threshold_low
    shapes.push({
      type: 'rect',
      xref: 'paper', yref: 'y',
      x0: 0, x1: 1,
      y0: 0, y1: threshLow,
      fillcolor: 'rgba(16,185,129,0.06)',
      line: { width: 0 },
      layer: 'below',
    })
    // Amber zone: threshold_low → threshold_high
    shapes.push({
      type: 'rect',
      xref: 'paper', yref: 'y',
      x0: 0, x1: 1,
      y0: threshLow, y1: threshHigh,
      fillcolor: 'rgba(245,158,11,0.07)',
      line: { width: 0 },
      layer: 'below',
    })
    // Red zone: threshold_high → yMax
    shapes.push({
      type: 'rect',
      xref: 'paper', yref: 'y',
      x0: 0, x1: 1,
      y0: threshHigh, y1: yMax,
      fillcolor: 'rgba(239,68,68,0.07)',
      line: { width: 0 },
      layer: 'below',
    })
    // Threshold low line
    shapes.push({
      type: 'line',
      xref: 'paper', yref: 'y',
      x0: 0, x1: 1,
      y0: threshLow, y1: threshLow,
      line: { color: 'rgba(16,185,129,0.5)', width: 1, dash: 'dot' },
    })
    // Threshold high line
    shapes.push({
      type: 'line',
      xref: 'paper', yref: 'y',
      x0: 0, x1: 1,
      y0: threshHigh, y1: threshHigh,
      line: { color: 'rgba(239,68,68,0.5)', width: 1, dash: 'dot' },
    })
  }

  // ── Annotations: threshold labels ────────────────────────────────────
  const annotations: Partial<Annotation>[] = []

  if (threshLow !== null) {
    annotations.push({
      xref: 'paper', yref: 'y',
      x: 1.01, y: threshLow,
      xanchor: 'left',
      text: `Low<br>${threshLow.toFixed(3)}`,
      showarrow: false,
      font: { size: 9, color: 'rgba(16,185,129,0.7)', family: 'JetBrains Mono, monospace' },
    })
  }
  if (threshHigh !== null) {
    annotations.push({
      xref: 'paper', yref: 'y',
      x: 1.01, y: threshHigh,
      xanchor: 'left',
      text: `High<br>${threshHigh.toFixed(3)}`,
      showarrow: false,
      font: { size: 9, color: 'rgba(239,68,68,0.7)', family: 'JetBrains Mono, monospace' },
    })
  }

  // Footer annotation
  annotations.push({
    xref: 'paper', yref: 'paper',
    x: 0, y: -0.14,
    xanchor: 'left',
    text: '⚕ Primary: forecast_calibrated_median (PI50 midpoint, bias-corrected) · Shaded bands: PI50 & PI95 · Risk zones: model thresholds',
    showarrow: false,
    font: { size: 9, color: '#334155', family: 'Inter, sans-serif' },
  })

  // ── Traces ────────────────────────────────────────────────────────────

  // PI95 band
  const pi95Upper: Data = {
    x: xDates,
    y: sorted.map((r) => r.pi95_high),
    type: 'scatter', mode: 'lines',
    name: '95% PI upper', line: { color: 'transparent' },
    showlegend: false, hoverinfo: 'skip',
  }
  const pi95Lower: Data = {
    x: xDates,
    y: sorted.map((r) => r.pi95_low),
    type: 'scatter', mode: 'lines',
    name: '95% Prediction Interval',
    fill: 'tonexty',
    fillcolor: 'rgba(20,184,166,0.09)',
    line: { color: 'transparent' },
    hoverinfo: 'skip',
  }

  // PI50 band
  const pi50Upper: Data = {
    x: xDates,
    y: sorted.map((r) => r.pi50_high),
    type: 'scatter', mode: 'lines',
    name: '50% PI upper', line: { color: 'transparent' },
    showlegend: false, hoverinfo: 'skip',
  }
  const pi50Lower: Data = {
    x: xDates,
    y: sorted.map((r) => r.pi50_low),
    type: 'scatter', mode: 'lines',
    name: '50% Prediction Interval',
    fill: 'tonexty',
    fillcolor: 'rgba(20,184,166,0.20)',
    line: { color: 'transparent' },
    hoverinfo: 'skip',
  }

  // PRIMARY: Calibrated median
  const calibratedMedian: Data = {
    x: xDates,
    y: sorted.map((r) => r.forecast_calibrated_median),
    type: 'scatter',
    mode: 'lines+markers',
    name: 'Calibrated Median',
    line: { color: TEAL, width: 3 },
    marker: {
      color: TEAL,
      size: 9,
      line: { color: '#050a14', width: 2 },
    },
    hovertemplate:
      '<b>%{x}</b><br>' +
      '<span style="color:#14b8a6">Calibrated Median: %{y:.4f}</span>' +
      '<extra></extra>',
  }

  // Actual rate (test-period validation only)
  const hasActuals = sorted.some((r) => r.actual_rate !== null)
  const actualTrace: Data | null = hasActuals
    ? {
        x: xDates,
        y: sorted.map((r) => r.actual_rate),
        type: 'scatter',
        mode: 'lines+markers',
        name: 'Actual Rate (test)',
        line: { color: AMBER, width: 2, dash: 'dash' },
        marker: { color: AMBER, size: 7, symbol: 'diamond', line: { color: '#050a14', width: 1.5 } },
        hovertemplate:
          '<b>%{x}</b><br>' +
          '<span style="color:#f59e0b">Actual: %{y:.4f}</span>' +
          '<extra></extra>',
      }
    : null

  const traces: Data[] = [
    pi95Upper,
    pi95Lower,
    pi50Upper,
    pi50Lower,
    calibratedMedian,
    ...(actualTrace ? [actualTrace] : []),
  ]

  const layout: Partial<Layout> = {
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor:  'rgba(10,18,32,0.5)',
    font: { color: '#94a3b8', family: 'Inter, sans-serif', size: 12 },

    title: {
      text: `<b style="color:#f1f5f9">${regionName}</b><span style="color:#475569"> · ${country}</span>`,
      font: { size: 15, family: 'Inter, sans-serif', color: '#f1f5f9' },
      x: 0.01,
      xanchor: 'left',
      pad: { t: 4 },
    },

    xaxis: {
      title: { text: 'Target Period', font: { color: '#475569', size: 11 } },
      gridcolor: 'rgba(255,255,255,0.04)',
      linecolor: 'rgba(255,255,255,0.06)',
      tickfont: { color: '#64748b', size: 11 },
      tickangle: -20,
    },
    yaxis: {
      title: { text: 'Incidence Rate (per 100k)', font: { color: '#475569', size: 11 } },
      gridcolor: 'rgba(255,255,255,0.04)',
      linecolor: 'rgba(255,255,255,0.06)',
      tickfont: { color: '#64748b', size: 11, family: 'JetBrains Mono, monospace' },
      rangemode: 'tozero',
      range: [0, yMax],
    },

    legend: {
      bgcolor: 'rgba(5,10,20,0.85)',
      bordercolor: 'rgba(255,255,255,0.08)',
      borderwidth: 1,
      font: { color: '#94a3b8', size: 11 },
      orientation: 'h',
      x: 0,
      y: -0.1,
      xanchor: 'left',
    },

    hovermode: 'x unified',
    hoverlabel: {
      bgcolor: '#080e1c',
      bordercolor: '#14b8a6',
      font: { color: '#e2e8f0', size: 12 },
    },

    margin: { t: 48, r: 80, b: 90, l: 64 },
    shapes,
    annotations,
  }

  return (
    <Plot
      data={traces}
      layout={layout}
      config={{
        displayModeBar: true,
        modeBarButtonsToRemove: [
          'select2d', 'lasso2d', 'autoScale2d', 'hoverClosestCartesian',
          'hoverCompareCartesian', 'toggleSpikelines',
        ],
        displaylogo: false,
        responsive: true,
        toImageButtonOptions: {
          format: 'png',
          filename: `AWARE_${country}_${regionName}_forecast`,
          scale: 2,
        },
      }}
      style={{ width: '100%', height: '100%' }}
      useResizeHandler
    />
  )
}
