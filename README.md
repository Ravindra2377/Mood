# SOUL

A focused mood tracking, journaling, and emotional insights application.

One frontend (`mobile/`), one backend (`backend/`), one repository.

## Architecture

| Layer | Technology |
| --- | --- |
| Mobile framework | React Native + Expo (TypeScript) |
| Navigation | Expo Router |
| Client state | Zustand |
| Server state & API | TanStack Query |
| Animations | React Native Reanimated |
| Offline storage | Expo SQLite |
| Token storage | Expo SecureStore |
| Backend API | FastAPI (Python) |
| Database | PostgreSQL (Alembic migrations) |
| Builds & updates | EAS Build & EAS Update |

## Repository Structure

```text
Mood/
├── mobile/          # React Native + Expo (TypeScript) mobile app
├── backend/         # FastAPI backend, Alembic migrations, pytest suite
├── docs/            # Architecture notes and backend audit reports
├── docker/          # Container build files for API & Caddy
├── railway/         # Railway deployment env templates & notes
├── scripts/         # Backend smoke, auth, rate-limit, and header checks
└── .github/         # Backend CI workflows
```

> Legacy Android, iOS, Flutter (`soul/`, `soul_fresh/`), and web implementations are archived on the `archive/legacy-pre-expo` Git branch.

## Getting Started

### Mobile (`mobile/`)

```bash
cd mobile
npm install
npx expo start
```

Generate a preview APK or Play Store build with EAS:

```bash
eas build --platform android --profile preview
eas build --platform android --profile production
```

### Backend (`backend/`)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Run backend tests:

```bash
cd backend
pytest -q
```
