/**
 * AWARE Health — ProvinceList Component
 * Scrollable list of provinces with inline risk badges, sorted by severity.
 * Clicking a province fires onSelect with the region_id.
 * Hovering a province fires onHover with the region_id (for map highlight sync).
 *
 * Sort order: Emergency → Warning → Watch → None → Low risk → alphabetical.
 */

import RiskBadge from './RiskBadge'
import type { ForecastRecord, AlertLevel, RiskCategory } from '../../types/forecast'

interface ProvinceListProps {
  /** Forecast records (all horizons — we'll use horizon=1 for the summary row) */
  records: ForecastRecord[]
  selectedRegionId: string | null
  hoveredRegionId?: string | null
  onSelect: (regionId: string) => void
  onHover?: (regionId: string | null) => void
}

const ALERT_ORDER: Record<AlertLevel, number> = {
  Emergency: 0,
  Warning:   1,
  Watch:     2,
  None:      3,
}

const RISK_ORDER: Record<RiskCategory, number> = {
  high:   0,
  medium: 1,
  low:    2,
}

export default function ProvinceList({
  records,
  selectedRegionId,
  hoveredRegionId,
  onSelect,
  onHover,
}: ProvinceListProps) {
  // Get the horizon=1 (first forecast month) record per region for summary
  const regionSummaries = (() => {
    const map = new Map<string, ForecastRecord>()
    for (const r of records) {
      const existing = map.get(r.region_id)
      if (!existing || r.horizon < existing.horizon) {
        map.set(r.region_id, r)
      }
    }
    return [...map.values()].sort((a, b) => {
      const alertDiff = (ALERT_ORDER[a.alert_level] ?? 3) - (ALERT_ORDER[b.alert_level] ?? 3)
      if (alertDiff !== 0) return alertDiff
      const riskDiff = (RISK_ORDER[a.risk_category] ?? 2) - (RISK_ORDER[b.risk_category] ?? 2)
      if (riskDiff !== 0) return riskDiff
      return a.region_name.localeCompare(b.region_name)
    })
  })()

  if (regionSummaries.length === 0) {
    return (
      <div
        style={{
          padding: '24px 16px',
          textAlign: 'center',
          color: '#334155',
          fontSize: 12,
        }}
      >
        No province data available.
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '0 4px' }}>
      {regionSummaries.map((r) => {
        const isActive = selectedRegionId === r.region_id
        const isHovered = hoveredRegionId === r.region_id

        return (
          <button
            key={r.region_id}
            id={`province-${r.region_id}`}
            onClick={() => onSelect(r.region_id)}
            onMouseEnter={() => onHover?.(r.region_id)}
            onMouseLeave={() => onHover?.(null)}
            className={`province-item glass-card rounded-lg w-full text-left ${isActive ? 'active' : ''}`}
            style={{
              padding: '8px 10px',
              cursor: 'pointer',
              outline: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: isActive
                ? 'rgba(20,184,166,0.15)'
                : isHovered
                ? 'rgba(20,184,166,0.08)'
                : 'rgba(255,255,255,0.02)',
              borderColor: isActive
                ? 'rgba(20,184,166,0.6)'
                : isHovered
                ? 'rgba(20,184,166,0.35)'
                : 'rgba(255,255,255,0.05)',
              transform: isHovered ? 'translateX(2px)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            {/* Province name */}
            <span
              style={{
                flex: 1,
                fontSize: 12,
                fontWeight: isActive || isHovered ? 600 : 400,
                color: isActive ? '#5eead4' : isHovered ? '#cbd5e1' : '#94a3b8',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                minWidth: 0,
              }}
            >
              {r.region_name}
            </span>

            {/* Calibrated median value */}
            <span
              style={{
                fontSize: 11,
                color: isActive ? '#5eead4' : '#475569',
                fontFamily: 'JetBrains Mono, monospace',
                flexShrink: 0,
              }}
            >
              {r.forecast_calibrated_median.toFixed(3)}
            </span>

            {/* Risk badge — compact */}
            <RiskBadge risk={r.risk_category} size="sm" />
          </button>
        )
      })}
    </div>
  )
}
