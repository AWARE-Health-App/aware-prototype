/**
 * AWARE Health Frontend — Main Dashboard Page
 *
 * Layout:
 *   ┌────────────────────────────────────────────────────────┐
 *   │  Header: AWARE Health branding + status bar             │
 *   ├───────────────────┬────────────────────────────────────┤
 *   │  LEFT PANEL       │  RIGHT PANEL                       │
 *   │  Leaflet Map      │  Region selector + Forecast Chart  │
 *   │  (click to pick   │  (province drill-down)             │
 *   │   country)        │                                    │
 *   └───────────────────┴────────────────────────────────────┘
 *
 * State flow:
 *   Map click → selectedCountry → useForecast hook → ForecastTrendChart
 */

import { useState, useMemo } from 'react'
import ForecastMap from '../components/Map/ForecastMap'
import ForecastTrendChart from '../components/Charts/ForecastTrendChart'
import { useForecast } from '../api/forecasts'
import type { ForecastRecord } from '../types/forecast'

/** Default issue date to display on first load */
const DEFAULT_ISSUE_DATE = '2026-W31'

export default function Dashboard() {
  // --- State: which country and region the user has selected ---
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null)
  const [selectedIssueDate, setSelectedIssueDate] = useState<string>(DEFAULT_ISSUE_DATE)
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null)

  // --- Fetch forecast data when a country is selected ---
  const {
    data: forecastDoc,
    isPending,
    isError,
    error,
  } = useForecast(selectedCountry, selectedIssueDate)

  // --- Derive list of unique regions from forecast data ---
  const regions = useMemo(() => {
    if (!forecastDoc) return []
    const seen = new Set<string>()
    return forecastDoc.forecasts
      .filter((r) => {
        if (seen.has(r.region_id)) return false
        seen.add(r.region_id)
        return true
      })
      .map((r) => ({ id: r.region_id, name: r.region_name }))
  }, [forecastDoc])

  // --- Filter records for the selected region ---
  const regionRecords = useMemo((): ForecastRecord[] => {
    if (!forecastDoc || !selectedRegionId) return []
    return forecastDoc.forecasts
      .filter((r) => r.region_id === selectedRegionId)
      .sort((a, b) => a.horizon - b.horizon)
  }, [forecastDoc, selectedRegionId])

  // --- Map callback ---
  function handleRegionSelect(code: string, issueDate: string) {
    setSelectedCountry(code)
    setSelectedIssueDate(issueDate)
    setSelectedRegionId(null)  // Reset region selection when country changes
  }

  // --- Region selector info ---
  const selectedRegionName = regionRecords[0]?.region_name ?? ''
  const selectedRegionCountry = regionRecords[0]?.country ?? ''

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--color-surface-base)' }}>

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <header
        className="flex items-center justify-between px-6 py-4 border-b"
        style={{ borderColor: 'var(--color-surface-border)', background: 'var(--color-surface-elevated)' }}
      >
        <div className="flex items-center gap-3">
          {/* Logo mark */}
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center font-black text-white text-sm"
            style={{ background: 'linear-gradient(135deg, #2563eb, #14b8a6)' }}
          >
            AW
          </div>
          <div>
            <h1 className="text-white font-bold text-lg leading-none">AWARE Health</h1>
            <p className="text-xs" style={{ color: '#64748b' }}>Disease Forecasting Platform · Prototype</p>
          </div>
        </div>

        {/* Schema version badge */}
        <div
          className="px-3 py-1 rounded-full text-xs font-mono"
          style={{ background: 'rgba(37,99,235,0.15)', color: '#93c5fd', border: '1px solid rgba(59,130,246,0.3)' }}
        >
          dssm-0.3.0-seascal
        </div>
      </header>

      {/* ── Main Content ───────────────────────────────────────────────── */}
      <main className="flex flex-1 overflow-hidden">

        {/* ── LEFT: Map Panel ──────────────────────────────────────────── */}
        <section
          className="w-2/5 flex flex-col border-r"
          style={{ borderColor: 'var(--color-surface-border)' }}
        >
          <div
            className="px-4 py-3 border-b text-sm font-medium"
            style={{ borderColor: 'var(--color-surface-border)', color: '#94a3b8' }}
          >
            📍 Select a country
          </div>
          <div className="flex-1 p-3">
            <ForecastMap
              selectedCountry={selectedCountry}
              onRegionSelect={handleRegionSelect}
            />
          </div>
        </section>

        {/* ── RIGHT: Chart Panel ───────────────────────────────────────── */}
        <section className="flex-1 flex flex-col overflow-hidden">

          {/* Control bar: region selector */}
          <div
            className="flex items-center gap-4 px-5 py-3 border-b"
            style={{ borderColor: 'var(--color-surface-border)', background: 'var(--color-surface-elevated)' }}
          >
            {selectedCountry ? (
              <>
                <span className="text-sm" style={{ color: '#94a3b8' }}>Province:</span>
                <select
                  id="region-select"
                  className="text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2"
                  style={{
                    background: 'var(--color-surface-card)',
                    color: '#e2e8f0',
                    border: '1px solid rgba(59,130,246,0.3)',
                  }}
                  value={selectedRegionId ?? ''}
                  onChange={(e) => setSelectedRegionId(e.target.value || null)}
                  disabled={isPending}
                >
                  <option value="">{isPending ? 'Loading...' : `— Select province (${regions.length}) —`}</option>
                  {regions.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </>
            ) : (
              <p className="text-sm" style={{ color: '#475569' }}>Click a country on the map to load forecasts.</p>
            )}
          </div>

          {/* Chart area */}
          <div className="flex-1 p-4 overflow-hidden">
            {!selectedCountry && (
              <div className="flex flex-col items-center justify-center h-full gap-4" style={{ color: '#334155' }}>
                <div className="text-6xl">🗺️</div>
                <p className="text-lg font-medium">Select a country on the map</p>
                <p className="text-sm">Taiwan · Nepal · Vietnam</p>
              </div>
            )}

            {selectedCountry && isPending && (
              <div className="flex items-center justify-center h-full gap-3" style={{ color: '#64748b' }}>
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-500 border-t-transparent" />
                <span>Loading forecast data...</span>
              </div>
            )}

            {selectedCountry && isError && (
              <div className="flex flex-col items-center justify-center h-full gap-2">
                <div className="text-red-400 font-semibold">Failed to load forecast</div>
                <p className="text-sm" style={{ color: '#64748b' }}>
                  {error instanceof Error ? error.message : 'Unknown error'}
                </p>
              </div>
            )}

            {selectedCountry && !isPending && !isError && !selectedRegionId && regions.length > 0 && (
              <div className="flex flex-col items-center justify-center h-full gap-3" style={{ color: '#475569' }}>
                <div className="text-5xl">📊</div>
                <p className="text-base font-medium" style={{ color: '#94a3b8' }}>
                  Select a province from the dropdown above
                </p>
                <p className="text-sm">{regions.length} provinces available</p>
              </div>
            )}

            {selectedRegionId && regionRecords.length > 0 && (
              <ForecastTrendChart
                records={regionRecords}
                regionName={selectedRegionName}
                country={selectedRegionCountry}
              />
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
