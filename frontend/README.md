# AWARE Health — Frontend (React + Vite)

Disease forecasting dashboard for healthcare providers in Taiwan, Nepal, and Vietnam.

## Stack
- **React 19** + TypeScript
- **Vite 6** + `@tailwindcss/vite` (TailwindCSS v4 — CSS-first, no `tailwind.config.js`)
- **@tanstack/react-query v5** — server state management (`isPending`, not `isLoading`)
- **react-leaflet v5** — interactive map with VN/TW/NP country markers
- **react-plotly.js** — forecast trend charts with PI50/PI95 confidence bands

## Development

Do not run directly. Use `docker compose up` from the project root.

For direct local development (outside Docker):
```bash
cd frontend
npm install
npm run dev
```

## Visualization Rules

> ⚠️ Always use `forecast_calibrated_median` as the primary chart trace (solid teal line).
> Never render `forecast_mean` or `forecast_median` directly — these raw SSM values
> systematically overpredict in Vietnam and Taiwan.

The `ForecastTrendChart` component enforces this rule and renders:
1. **Calibrated Median** (primary, solid teal)
2. **PI50 band** (50% CI, shaded)
3. **PI95 band** (95% CI, lighter shaded)
4. **Actual Rate** (dashed, only when `actual_rate` is non-null in test data)

## TailwindCSS v4 Notes

This project uses TailwindCSS v4, which has a different setup from v3:
- No `tailwind.config.js` — configuration lives in `src/index.css` via `@theme {}`
- No `postcss.config.js` — uses the dedicated `@tailwindcss/vite` Vite plugin
- Import via `@import "tailwindcss"` instead of `@tailwind base/components/utilities`
