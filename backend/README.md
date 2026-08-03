# AWARE Health — Backend (FastAPI BFF)

Backend-for-Frontend service that fetches calibrated disease forecasts from S3
and serves them to the React dashboard.

## Stack
- **FastAPI** `0.141.x` — ASGI web framework
- **Pydantic v2** — data validation and schema enforcement
- **boto3** — AWS S3 client (routes to LocalStack locally, real AWS in production)
- **uvicorn** — ASGI server

## Local Development

Do not run directly. Use `docker compose up` from the project root.

For direct local development (outside Docker):
```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## API Docs
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Key Design Decisions
- **Zero database**: All data fetched from S3 as static JSON (Approach A)
- **Switchable endpoint**: Set `AWS_ENDPOINT_URL` to redirect boto3 between LocalStack and real AWS — zero code change needed for production
- **Schema enforcement**: All S3 JSON is validated against `dssm-0.3.0-seascal` Pydantic models on read
- **Read-only BFF**: Only `GET` and `OPTIONS` methods are allowed (CORS config)
