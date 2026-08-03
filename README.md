# AWARE Health — Prototype Repository

> **Climate & Public Health Early Warning System**
> Local development prototype · Schema: `dssm-0.3.0-seascal`

[![License: Private](https://img.shields.io/badge/License-Private-red.svg)]()
[![Schema](https://img.shields.io/badge/Schema-dssm--0.3.0--seascal-blue)]()
[![Stack](https://img.shields.io/badge/Stack-FastAPI%20%7C%20React%20%7C%20LocalStack-green)]()

## Overview

This repository contains the **local development prototype** of the AWARE Health disease forecasting platform. It serves calibrated dengue and vector-borne disease forecasts for **Taiwan**, **Nepal**, and **Vietnam** to healthcare providers.

> **Production platform** lives in [`aware-platform-prod`](https://github.com/AWARE-Health-App/aware-platform-prod) and targets AWS S3 + CloudFront + App Runner + Cognito.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                  Docker Compose (local dev)                   │
│                                                               │
│  ┌─────────────┐    ┌──────────────────┐    ┌─────────────┐  │
│  │  LocalStack  │    │  FastAPI BFF     │    │  React/Vite │  │
│  │  (mock S3)   │◄───│  port :8000      │◄───│  port :5173 │  │
│  │  port :4566  │    │  boto3 client    │    │  Vite proxy │  │
│  └──────┬───────┘    └──────────────────┘    └─────────────┘  │
│         │                                                      │
│  init-s3.sh (auto-run on ready)                               │
│  Creates bucket + uploads seed forecast JSON                  │
└──────────────────────────────────────────────────────────────┘
```

**Storage Strategy (Approach A):** Forecast data is served directly from S3 as static JSON. No relational database is used in the prototype.

---

## Quickstart

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) ≥ 4.x
- [Git](https://git-scm.com/) ≥ 2.x

### 1. Clone and configure

```bash
git clone https://github.com/AWARE-Health-App/aware-prototype.git
cd aware-prototype
cp .env.example .env.local   # Defaults work out of the box for local dev
```

### 2. Start the full stack

```bash
docker compose --env-file .env.local up --build
```

Services start in order: **LocalStack → Backend → Frontend**.
LocalStack runs `localstack/init-s3.sh` automatically, which creates the S3 bucket and uploads seed forecast data.

### 3. Open the dashboard

```
http://localhost:5173
```

Click a country marker on the map → select a province → view the calibrated forecast chart.

---

## API Reference

FastAPI auto-generates interactive docs at:
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Liveness probe |
| `GET` | `/api/v1/forecasts` | List available forecast keys |
| `GET` | `/api/v1/forecasts/{country}/{issue_date}` | Fetch forecast document |

---

## Data Contract

Schema version: **`dssm-0.3.0-seascal`**

> ⚠️ **Critical rule**: Always use `forecast_calibrated_median` as the primary point estimate for all charts and displays. **Do NOT use** `forecast_mean` or `forecast_median` — these are raw SSM outputs that systematically overpredict in Vietnam and Taiwan.

Key fields:

| Field | Type | Description |
|-------|------|-------------|
| `forecast_calibrated_median` | `float` | **PRIMARY** — PI50 midpoint, bias-corrected |
| `pi50_low` / `pi50_high` | `float` | 50% prediction interval |
| `pi95_low` / `pi95_high` | `float` | 95% prediction interval |
| `risk_category` | `low\|medium\|high` | Deterministic classification |
| `alert_level` | `None\|Watch\|Warning\|Emergency` | Alert level for providers |
| `actual_rate` | `float\|null` | **Test period only** — null in operational forecasts |

---

## Branch Strategy

| Branch | Purpose | Protection |
|--------|---------|------------|
| `main` | Stable, deployable | ✅ Protected (PR required) |
| `develop` | Integration branch | ✅ Protected (PR required) |
| `feat/*` | New features | Branch from `develop` |
| `fix/*` | Bug fixes | Branch from `develop` |
| `docs/*` | Documentation only | Branch from `develop` |

---

## Project Structure

```
aware-prototype/
├── docker-compose.yml          # Orchestrates LocalStack + Backend + Frontend
├── .env.example                # Copy to .env.local (gitignored)
├── .gitignore
│
├── localstack/
│   └── init-s3.sh              # Auto-runs: creates bucket + uploads seed data
│
├── data/
│   └── forecasts/              # Seed forecast JSON files (dssm-0.3.0-seascal)
│       └── VN_2026-W31.json
│
├── backend/                    # FastAPI BFF
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py             # App entry point, CORS, router registration
│       ├── core/config.py      # Pydantic BaseSettings
│       ├── api/v1/             # REST endpoints
│       ├── schemas/forecast.py # Pydantic models (data contract)
│       ├── services/           # Business logic
│       └── infrastructure/     # S3 client
│
└── frontend/                   # React 19 + Vite + TailwindCSS v4
    ├── Dockerfile
    ├── package.json
    ├── vite.config.ts          # Vite proxy + TailwindCSS v4 plugin
    └── src/
        ├── types/forecast.ts   # TypeScript types (mirrors Pydantic)
        ├── api/forecasts.ts    # React Query v5 hooks
        ├── components/
        │   ├── Map/            # Leaflet map
        │   └── Charts/         # Plotly forecast chart
        └── pages/Dashboard.tsx
```

---

## Verification

```bash
# 1. Check LocalStack health + init script completion
curl http://localhost:4566/_localstack/health

# 2. Verify seed data was uploaded to S3
AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test \
  aws --endpoint-url=http://localhost:4566 s3 ls s3://aware-health-forecasts-local/forecasts/

# 3. Check FastAPI health
curl http://localhost:8000/health

# 4. List forecasts via BFF
curl http://localhost:8000/api/v1/forecasts | python -m json.tool

# 5. Fetch a specific forecast
curl http://localhost:8000/api/v1/forecasts/VN/2026-W31 | python -m json.tool
```

---

## Team

| Role | Responsibility |
|------|----------------|
| Lead Architect | Backend, infra, data contracts, architecture |
| Part-time UI Dev | React components, map, chart integrations |

---

## Related Repositories

| Repo | Description |
|------|-------------|
| [`aware-prototype`](https://github.com/AWARE-Health-App/aware-prototype) | This repo — local dev prototype |
| [`aware-platform-prod`](https://github.com/AWARE-Health-App/aware-platform-prod) | Production platform (post-prototype) |
