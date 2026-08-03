/**
 * AWARE Health Frontend — Forecast Map Component
 *
 * Renders a Leaflet map centered on Southeast/South Asia with clickable
 * markers for each supported country (Vietnam, Taiwan, Nepal).
 *
 * On marker click, calls onRegionSelect with the selected country code
 * so the parent Dashboard can trigger a forecast fetch via React Query.
 *
 * IMPORTANT: Leaflet CSS must be loaded globally (in index.html) before
 * this component renders, otherwise map tiles won't appear.
 */

import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip } from 'react-leaflet'
import type { RegionMarker } from '../../types/forecast'

/** Static list of supported country markers */
const REGION_MARKERS: RegionMarker[] = [
  { code: 'VN', name: 'Vietnam',  lat: 14.1,  lng: 108.3, defaultIssueDate: '2026-W31' },
  { code: 'TW', name: 'Taiwan',   lat: 23.7,  lng: 121.0, defaultIssueDate: '2026-W31' },
  { code: 'NP', name: 'Nepal',    lat: 28.4,  lng: 84.1,  defaultIssueDate: '2026-W31' },
]

/** Color map for risk categories */
const RISK_COLORS: Record<string, string> = {
  high:   '#ef4444',
  medium: '#f59e0b',
  low:    '#10b981',
  none:   '#3b82f6',  // Default: brand blue when no risk data
}

interface ForecastMapProps {
  /** Currently selected country code (used to highlight the active marker) */
  selectedCountry: string | null
  /** Callback fired when a region marker is clicked */
  onRegionSelect: (code: string, issueDate: string) => void
  /** Optional: risk category per country code (used to colour markers) */
  riskByCountry?: Record<string, string>
}

export default function ForecastMap({
  selectedCountry,
  onRegionSelect,
  riskByCountry = {},
}: ForecastMapProps) {
  return (
    <MapContainer
      center={[15, 105]}     // Centered on Indochina peninsula
      zoom={4}
      className="w-full h-full rounded-xl"
      style={{ background: '#0d1529', minHeight: '400px' }}
      scrollWheelZoom={true}
    >
      {/* OpenStreetMap tiles — swap for Mapbox/Stamen in production */}
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {REGION_MARKERS.map((region) => {
        const isSelected = selectedCountry === region.code
        const riskColor = RISK_COLORS[riskByCountry[region.code] ?? 'none']

        return (
          <CircleMarker
            key={region.code}
            center={[region.lat, region.lng]}
            radius={isSelected ? 18 : 12}
            pathOptions={{
              fillColor: riskColor,
              color: isSelected ? '#ffffff' : riskColor,
              weight: isSelected ? 3 : 1.5,
              fillOpacity: 0.85,
              opacity: 1,
            }}
            eventHandlers={{
              click: () => onRegionSelect(region.code, region.defaultIssueDate),
            }}
          >
            {/* Tooltip: always visible label */}
            <Tooltip direction="top" offset={[0, -10]} permanent={isSelected}>
              <span className="font-semibold">{region.name}</span>
              {riskByCountry[region.code] && (
                <span className="ml-1 opacity-75">
                  ({riskByCountry[region.code]})
                </span>
              )}
            </Tooltip>

            {/* Popup: shown on click */}
            <Popup>
              <div className="text-sm">
                <p className="font-bold text-base mb-1">{region.name}</p>
                <p className="text-gray-600">Code: {region.code}</p>
                <button
                  className="mt-2 px-3 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700"
                  onClick={() => onRegionSelect(region.code, region.defaultIssueDate)}
                >
                  View Forecast
                </button>
              </div>
            </Popup>
          </CircleMarker>
        )
      })}
    </MapContainer>
  )
}
