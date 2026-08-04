/**
 * AWARE Health — KpiCard Component
 * Single-value stat card for the dashboard KPI row.
 * Shows a label, big value, optional sub-label, and an accent color.
 *
 * Used to surface at-a-glance clinical information:
 *   - Calibrated median incidence rate
 *   - Risk probability breakdown
 *   - PI95 uncertainty range
 *   - Trend signal
 */

import type { ReactNode } from 'react'

interface KpiCardProps {
  label: string
  value: ReactNode
  sub?: string
  accent?: string     // Hex color for the top border accent
  icon?: string       // Emoji or single character icon
  className?: string
}

export default function KpiCard({
  label,
  value,
  sub,
  accent = '#14b8a6',
  icon,
  className = '',
}: KpiCardProps) {
  return (
    <div
      className={`kpi-card glass-card rounded-xl p-4 flex flex-col gap-2 min-w-0 ${className}`}
      style={{
        borderTop: `2px solid ${accent}`,
      }}
    >
      {/* Label row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {icon && (
          <span style={{ fontSize: 14, lineHeight: 1 }}>{icon}</span>
        )}
        <span
          style={{
            fontSize: 10,
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: '#64748b',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {label}
        </span>
      </div>

      {/* Main value */}
      <div
        style={{
          fontSize: 22,
          fontWeight: 700,
          color: accent,
          fontFamily: "'JetBrains Mono', monospace",
          lineHeight: 1.1,
          wordBreak: 'break-all',
        }}
      >
        {value}
      </div>

      {/* Sub-label */}
      {sub && (
        <div
          style={{
            fontSize: 11,
            color: '#475569',
            marginTop: -2,
          }}
        >
          {sub}
        </div>
      )}
    </div>
  )
}
