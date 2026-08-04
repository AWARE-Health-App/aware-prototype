/**
 * AWARE Health — AlertBadge Component
 * Badge for alert levels: None / Watch / Warning / Emergency.
 * Emergency level pulses with a violet glow to demand clinical attention.
 */

import type { AlertLevel } from '../../types/forecast'

interface AlertBadgeProps {
  level: AlertLevel
  size?: 'sm' | 'md' | 'lg'
}

const CONFIG: Record<AlertLevel, { label: string; color: string; bg: string; icon: string; pulse: boolean }> = {
  None:      { label: 'No Alert',   color: '#64748b', bg: 'rgba(100,116,139,0.12)', icon: '●',  pulse: false },
  Watch:     { label: 'Watch',      color: '#f59e0b', bg: 'rgba(245,158,11,0.12)',  icon: '◆',  pulse: false },
  Warning:   { label: 'Warning',    color: '#ef4444', bg: 'rgba(239,68,68,0.15)',   icon: '▲',  pulse: false },
  Emergency: { label: 'Emergency',  color: '#a855f7', bg: 'rgba(168,85,247,0.15)',  icon: '⚠',  pulse: true  },
}

export default function AlertBadge({ level, size = 'md' }: AlertBadgeProps) {
  const cfg = CONFIG[level] ?? CONFIG['None']

  const sizeStyles = {
    sm: { padding: '3px 8px',  fontSize: '10px', gap: 4 },
    md: { padding: '4px 12px', fontSize: '11px', gap: 5 },
    lg: { padding: '6px 14px', fontSize: '13px', gap: 6 },
  }[size]

  return (
    <span
      className={cfg.pulse ? 'animate-glow-pulse' : ''}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: sizeStyles.gap,
        padding: sizeStyles.padding,
        borderRadius: 20,
        fontSize: sizeStyles.fontSize,
        fontWeight: 700,
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
        color: cfg.color,
        background: cfg.bg,
        border: `1px solid ${cfg.color}44`,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ fontSize: sizeStyles.fontSize }}>{cfg.icon}</span>
      {cfg.label}
    </span>
  )
}
