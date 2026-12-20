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

## 3. High-Priority Structural Fixes (Completed)

1. **Alembic migration graph repaired (`backend/alembic/versions/`)**:
   - Registered all remaining SQLAlchemy models in `backend/app/models/__init__.py` and replaced the broken/branched legacy migration files with a clean, verified baseline migration (`initial_schema`), tested end-to-end with `alembic upgrade head` -> `downgrade base` -> `upgrade head`.
2. **Centralized DB sessions (`backend/app/database.py`)**:
   - Extracted `engine`, `SessionLocal`, and a FastAPI `get_db()` dependency generator into `app/database.py` (while re-exporting `engine`/`SessionLocal` from `app.main` for test compatibility). Migrated `dependencies.py`, `auth.py`, `moods.py`, `profile.py`, `privacy.py`, and `consent.py` to `Depends(get_db)`.
3. **Unified authentication (`backend/app/dependencies.py`)**:
   - Removed duplicate `get_current_user` from `app/controllers/moods.py` and duplicate bearer-token parsing from `auth.py`'s `/me`, routing all core endpoints through `app.dependencies.get_current_user`.

## 4. Remaining Medium/Low Items Before Production Launch

1. **Offline Sync support (Phase 6)**:
   - Add an optional client-generated idempotency key (`client_id`) and `updated_at` timestamp to `MoodEntry` and `JournalEntry`, plus a batch upsert endpoint (`POST /api/sync`) so Expo SQLite offline retries are idempotent and conflict-safe.
2. **Migrate remaining deferred controllers to `Depends(get_db)`**:
   - If any secondary controllers (`community`, `gamification`, `crisis`, `chat`, `timers`) are kept post-MVP, switch them from `from app.main import SessionLocal` to `Depends(get_db)`.
3. **Deprecations (Low)**:
   - Migrate Pydantic v1 `class Config` / `orm_mode = True` to Pydantic v2 `ConfigDict(from_attributes=True)`.
   - Replace `@app.on_event("startup")` with FastAPI `lifespan`.
   - Update `datetime.utcnow()` calls in tests/helpers to `datetime.now(timezone.utc)`.
