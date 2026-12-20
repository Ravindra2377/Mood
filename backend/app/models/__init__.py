from sqlalchemy.ext.declarative import declarative_base

Base = declarative_base()

# Import all models so every table is registered on Base.metadata (used by Alembic & startup)
from app.models import analytics  # noqa: F401, E402
from app.models import community  # noqa: F401, E402
from app.models import consent_audit  # noqa: F401, E402
from app.models import consent_event  # noqa: F401, E402
from app.models import conversation  # noqa: F401, E402
from app.models import crisis  # noqa: F401, E402
from app.models import gamification  # noqa: F401, E402
from app.models import journal_entry  # noqa: F401, E402
from app.models import mood_entry  # noqa: F401, E402
from app.models import personalization  # noqa: F401, E402
from app.models import profile  # noqa: F401, E402
from app.models import refresh_token  # noqa: F401, E402
from app.models import sleep_entry  # noqa: F401, E402
from app.models import stopwatch  # noqa: F401, E402
from app.models import symptom_entry  # noqa: F401, E402
from app.models import timer  # noqa: F401, E402
from app.models import translation  # noqa: F401, E402
from app.models import user  # noqa: F401, E402

__all_models__ = [
    user,
    mood_entry,
    profile,
    conversation,
    gamification,
    refresh_token,
    consent_audit,
    consent_event,
    journal_entry,
    symptom_entry,
    sleep_entry,
    stopwatch,
    timer,
    personalization,
    community,
    crisis,
    translation,
    analytics,
]
