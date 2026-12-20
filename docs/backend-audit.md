# SOUL Backend Audit & Simplification Report (Phase 3)

## 1. Critical Blockers Found & Fixed

During the Phase 3 audit, the existing FastAPI backend could not boot or pass tests due to leftover merge-conflict damage and missing dependency pins. All blocking issues below have been fixed and verified with `pytest` (**31/31 passing**):

1. **Syntax error in `backend/app/main.py`**: A broken `try:` block inside `accept_language_middleware` omitted `candidate = parse_accept_language(...)` and its `except` clause. Restored and cleaned up unused imports and app title (`SOUL Backend`).
2. **Unresolved Git merge conflict in `backend/app/controllers/auth.py`**: Removed stray `<<<<<<< HEAD` / `>>>>>>> feat/android-flavors-otp-version-bump` markers and added the missing `finally: db.close()` block in `verify_otp`.
3. **Broken SlowAPI rate-limit decorators (`auth.py` and `consent.py`)**: `@limiter.limit(...)` was placed above `@router.<method>(...)` and 6 handlers in `auth.py` lacked the required `request: Request` parameter, causing an import-time crash. Fixed decorator ordering and signatures across all rate-limited routes.
4. **`RATELIMIT_ENABLED=false` bug in `backend/app/limits.py`**: SlowAPI reads `RATELIMIT_ENABLED` from the environment as a string (`"false"`), which is truthy in Python. Explicitly coerced `limiter.enabled` to a boolean and skipped registering `SlowAPIMiddleware` when disabled.
5. **Missing / incompatible dependencies in `backend/requirements.txt`**:
   - Bumped `psycopg2-binary` from `2.9.6` to `2.9.10` for Python 3.12 prebuilt wheels.
   - Added `pydantic[email]`, `pydantic-settings==2.10.1`, `python-multipart`, `cryptography`, `gunicorn` (used by `docker/Dockerfile.api`), and `httpx` (used by FastAPI `TestClient`).
6. **Test harness setup**: Added `backend/pytest.ini` (`pythonpath = .`) and defaulted `REDIS_URL=""` and `RATELIMIT_ENABLED="false"` in `tests/conftest.py` so `pytest -q` works reliably locally and in CI.
7. **Dead debug clutter removed**: Removed `tmp_debug_signup.py`, `tests/debug_signup.py`, `scripts/debug_signup.py`, `scripts/debug_token_resp.py`, `tools/debug_signup.py`, duplicate `backend/.github/`, and hardcoded Windows PowerShell scripts (`fix_docker_and_start.ps1`, `start_db_and_migrate.ps1`). Also fixed the broken `Mood/scripts/` path in `.github/workflows/backend-smoke.yml`.

## 2. Endpoint Inventory & Scope Boundary

The backend currently mounts **14 controllers (72 routes)**. To keep SOUL focused during the mobile rewrite, only the **Core v1** modules should be wired into `mobile/` during Phases 4–7.

### Core v1 (Active for Expo Mobile App)
- **Auth (`/api/auth`)** — `/signup`, `/login`, `/token`, `/refresh`, `/logout`, `/me`, `/password-reset/*`, `/otp/request`, `/verify-otp`
- **Moods & Journaling (`/api`)** — `GET/POST /moods`, `GET/POST /journals`, `PUT/DELETE /journals/{id}`, `GET/POST /symptoms`
- **Emotional Insights (`/api`)** — `GET /moods/analytics`, `GET /moods/analytics/daily`, `GET /journals/summary`, `GET /sleep/metric`
- **Profile, Privacy & Consent (`/api`)** — `GET/PATCH /profile`, `GET /privacy/export`, `POST /privacy/delete`, `GET /consent/current`, `POST /consent/submit`
- **Health (`/healthz`, `/readyz`)** — DB, Redis, and Twilio readiness checks

### Deferred / Post-MVP (Retained for now; do not build mobile UI yet)
- `chat.py` (3 routes — premature AI chat)
- `community.py` (12 routes — groups, posts, moderation)
- `gamification.py` (11 routes — points ledger, achievements, rewards)
- `personalization.py` (4 routes — rule-based recommendations & schedule)
- `crisis.py` (6 routes — keyword/ML detector & alert dashboard)
- `timers.py` (5 routes — stopwatches & timers)
- `admin.py` (1 route — static HTML analytics view)

> Once Phase 5–7 mobile integration is complete, any unused deferred controllers can be cleanly archived or feature-flagged off without disrupting core tables.

## 3. Recommended Simplifications Before Production Launch

These items are **not** blocking local development or Phases 4–5, but should be addressed before deploying to production PostgreSQL:

1. **Repair Alembic migration graph (`backend/alembic/versions/`)**:
   - Currently `alembic upgrade head` cannot traverse the history because 3 migrations reference non-existent `down_revision` IDs (`e5f6a7b8c9_add_source_ua_to_consent_audits`, `4fd1da309f17_initial`, `k1`) and there are unmerged branches.
   - **Action**: Squash into a single verified baseline migration before provisioning the production PostgreSQL database.
2. **Extract `app/database.py` and use `Depends(get_db)`**:
   - Controllers currently execute `from app.main import SessionLocal` inside 70+ handlers and manually open/close sessions. Extracting `engine`, `SessionLocal`, and a `get_db()` generator into `app/database.py` removes circular imports and simplifies testing.
3. **Remove duplicate `get_current_user` in `moods.py`**:
   - `app/controllers/moods.py` defines its own `get_current_user` instead of importing the canonical one from `app/dependencies.py`.
4. **Offline Sync support (Phase 6)**:
   - Add an optional client-generated idempotency key (`client_id`) and `updated_at` timestamp to `MoodEntry` and `JournalEntry`, plus a batch upsert endpoint (`POST /api/sync`) so Expo SQLite offline retries are idempotent and conflict-safe.
5. **Deprecations**:
   - Migrate Pydantic v1 `class Config` / `orm_mode = True` to Pydantic v2 `ConfigDict(from_attributes=True)`.
   - Replace `@app.on_event("startup")` with FastAPI `lifespan`.
   - Update `datetime.utcnow()` calls in tests/helpers to `datetime.now(timezone.utc)`.
