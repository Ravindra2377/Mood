# SOUL Backend (FastAPI)

FastAPI backend for the SOUL mobile app, providing authentication, mood tracking, encrypted journaling, emotional insights, profile management, and privacy/consent endpoints.

## Local Development

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI docs are available at `http://localhost:8000/docs`.

## Running Tests

```bash
cd backend
pytest -q
```

Tests run against a local SQLite database (`test_db.sqlite3`) with rate limiting disabled by default via `tests/conftest.py`.

## Configuration

See `.env.example` for all supported variables, including:
- `DATABASE_URL` — PostgreSQL URL in production, SQLite (`sqlite:///./mh.db`) in local development
- `REDIS_URL` — Redis URL for SlowAPI distributed rate limiting
- `SECRET_KEY` — JWT signing secret
- `CORS_ORIGINS` — Comma-separated allowed origins in non-dev environments
- `DATA_ENCRYPTION_KEY` / `KMS_KEY_ID` — Optional encryption at rest for journal entries
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID` — Optional SMS OTP verification

## Docker Compose (API + Postgres)

```bash
cd backend
docker compose up --build
```

## Key Rotation CLI

Dry-run by default:

```bash
python scripts/rotate_keys.py --kms-key-id <KMS_KEY_ID> --batch 100
```

Apply changes:

```bash
python scripts/rotate_keys.py --kms-key-id <KMS_KEY_ID> --batch 100 --commit --yes
```
