from collections import Counter
from datetime import datetime, timedelta, timezone
import json
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.journal_entry import JournalEntry
from app.models.mood_entry import MoodEntry
from app.models.sleep_entry import SleepEntry
from app.models.symptom_entry import SymptomEntry
from app.models.user import User
from app.schemas.journal import JournalCreate, JournalRead
from app.schemas.mood import MoodCreate, MoodRead
from app.schemas.symptom import AnalyticsSummary, SymptomCreate, SymptomRead
from app.services.analytics import record_event

router = APIRouter()


def _encrypt_journal_content(content: str | None) -> tuple[str, str | None]:
    from app.services.crypto import encrypt_text

    content_enc = encrypt_text(content) if content else ""
    encryption_key = None
    try:
        doc = json.loads(content_enc)
        if isinstance(doc, dict) and "ct" in doc and "ek" in doc:
            return doc["ct"], doc["ek"]
    except Exception:
        pass
    return content_enc, encryption_key


def _decrypt_journal_entry(entry: JournalEntry) -> None:
    try:
        if not getattr(entry, "content", None):
            return
        if getattr(entry, "encryption_key", None):
            from app.services.envelope_crypto import decrypt_from_kms

            entry.content = decrypt_from_kms(entry.content, entry.encryption_key)
        else:
            from app.services.crypto import decrypt_text

            entry.content = decrypt_text(entry.content)
    except Exception:
        pass


def _parse_entry_date(raw):
    if not raw:
        return None
    try:
        if isinstance(raw, str):
            return datetime.fromisoformat(raw).date()
        if hasattr(raw, "date"):
            return raw.date()
        return raw
    except Exception:
        return None


@router.get("/moods", response_model=List[MoodRead])
def list_moods(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    return (
        db.query(MoodEntry)
        .filter(MoodEntry.user_id == user.id)
        .order_by(MoodEntry.created_at.desc())
        .all()
    )


@router.post("/moods", response_model=MoodRead)
def create_mood(
    entry_in: MoodCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = MoodEntry(user_id=user.id, score=entry_in.score, note=entry_in.note)
    db.add(entry)
    db.commit()
    db.refresh(entry)
    try:
        record_event("mood.create", user_id=user.id, props={"score": entry.score})
    except Exception:
        pass
    return entry


@router.post("/journals", response_model=JournalRead)
def create_journal(
    payload: JournalCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ciphertext, encryption_key = _encrypt_journal_content(payload.content)
    entry_date_val = _parse_entry_date(getattr(payload, "entry_date", None))

    j = JournalEntry(
        user_id=user.id,
        title=payload.title,
        content=ciphertext,
        encryption_key=encryption_key,
        entry_date=entry_date_val,
        progress=getattr(payload, "progress", None),
    )
    db.add(j)
    db.commit()
    db.refresh(j)
    _decrypt_journal_entry(j)
    return j


@router.get("/journals", response_model=list[JournalRead])
def list_journals(
    date: str | None = None,
    start: str | None = None,
    end: str | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List journals for the current user.

    Optional query parameters:
      - date: YYYY-MM-DD to return entries for a specific day
      - start, end: ISO datetimes to return entries in a date range
    """
    q = db.query(JournalEntry).filter(JournalEntry.user_id == user.id)
    try:
        if date:
            d = datetime.fromisoformat(date).date()
            q = q.filter(JournalEntry.entry_date == d)
        else:
            if start:
                s_dt = datetime.fromisoformat(start)
                if s_dt.tzinfo is None:
                    s_dt = s_dt.replace(tzinfo=timezone.utc)
                q = q.filter(JournalEntry.created_at >= s_dt)
            if end:
                e_dt = datetime.fromisoformat(end)
                if e_dt.tzinfo is None:
                    e_dt = e_dt.replace(tzinfo=timezone.utc)
                q = q.filter(JournalEntry.created_at <= e_dt)
    except Exception:
        pass

    items = q.order_by(JournalEntry.created_at.desc()).all()
    for it in items:
        _decrypt_journal_entry(it)
    return items


@router.put("/journals/{journal_id}", response_model=JournalRead)
def update_journal(
    journal_id: int,
    payload: JournalCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update an existing journal entry owned by the current user."""
    j = (
        db.query(JournalEntry)
        .filter(JournalEntry.id == journal_id, JournalEntry.user_id == user.id)
        .first()
    )
    if not j:
        raise HTTPException(status_code=404, detail="Journal not found")

    ciphertext, encryption_key = _encrypt_journal_content(payload.content)
    j.title = payload.title
    j.content = ciphertext
    j.encryption_key = encryption_key

    parsed_date = _parse_entry_date(getattr(payload, "entry_date", None))
    if parsed_date is not None:
        j.entry_date = parsed_date
    if getattr(payload, "progress", None) is not None:
        j.progress = payload.progress

    db.add(j)
    db.commit()
    db.refresh(j)
    _decrypt_journal_entry(j)
    return j


@router.delete("/journals/{journal_id}")
def delete_journal(
    journal_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a journal entry owned by the user."""
    j = (
        db.query(JournalEntry)
        .filter(JournalEntry.id == journal_id, JournalEntry.user_id == user.id)
        .first()
    )
    if not j:
        raise HTTPException(status_code=404, detail="Journal not found")
    db.delete(j)
    db.commit()
    return {"status": "deleted"}


@router.post("/symptoms", response_model=SymptomRead)
def create_symptom(
    payload: SymptomCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    s = SymptomEntry(
        user_id=user.id,
        symptom=payload.symptom,
        severity=payload.severity,
        note=payload.note,
    )
    db.add(s)
    db.commit()
    db.refresh(s)
    return s


@router.get("/symptoms", response_model=list[SymptomRead])
def list_symptoms(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    return (
        db.query(SymptomEntry)
        .filter(SymptomEntry.user_id == user.id)
        .order_by(SymptomEntry.created_at.desc())
        .all()
    )


@router.get("/moods/analytics", response_model=AnalyticsSummary)
def mood_analytics(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    moods = db.query(MoodEntry).filter(MoodEntry.user_id == user.id).all()
    avg = (sum(m.score for m in moods) / len(moods)) if moods else None
    count = len(moods)
    symptoms = db.query(SymptomEntry).filter(SymptomEntry.user_id == user.id).all()
    most_common = (
        [s for s, _ in Counter([sym.symptom for sym in symptoms]).most_common(3)]
        if symptoms
        else []
    )
    return AnalyticsSummary(
        average_mood=avg, entries_count=count, most_common_symptoms=most_common
    )


@router.get("/moods/analytics/daily")
def mood_analytics_daily(
    start: str | None = None,
    end: str | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return daily mood averages and counts between start and end (ISO dates). Defaults to last 30 days."""
    if end:
        end_dt = datetime.fromisoformat(end)
        if end_dt.tzinfo is None:
            end_dt = end_dt.replace(tzinfo=timezone.utc)
    else:
        end_dt = datetime.now(timezone.utc)
    if start:
        start_dt = datetime.fromisoformat(start)
        if start_dt.tzinfo is None:
            start_dt = start_dt.replace(tzinfo=timezone.utc)
    else:
        start_dt = end_dt - timedelta(days=30)

    q = (
        db.query(
            func.date(MoodEntry.created_at).label("day"),
            func.avg(MoodEntry.score).label("avg_score"),
            func.count(MoodEntry.id).label("count"),
        )
        .filter(
            MoodEntry.user_id == user.id,
            MoodEntry.created_at >= start_dt,
            MoodEntry.created_at <= end_dt,
        )
        .group_by(func.date(MoodEntry.created_at))
        .order_by(func.date(MoodEntry.created_at).asc())
    )
    rows = q.all()
    result = [
        {
            "day": r.day.isoformat() if hasattr(r.day, "isoformat") else str(r.day),
            "average": float(r.avg_score) if r.avg_score is not None else None,
            "count": int(r.count),
        }
        for r in rows
    ]
    return {"start": start_dt.isoformat(), "end": end_dt.isoformat(), "daily": result}


@router.get("/journals/summary")
def journals_progress_summary(
    start: str | None = None,
    end: str | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return daily progress summary for journals between start and end dates."""
    if end:
        end_dt = datetime.fromisoformat(end)
        if end_dt.tzinfo is None:
            end_dt = end_dt.replace(tzinfo=timezone.utc)
    else:
        end_dt = datetime.now(timezone.utc)
    if start:
        start_dt = datetime.fromisoformat(start)
        if start_dt.tzinfo is None:
            start_dt = start_dt.replace(tzinfo=timezone.utc)
    else:
        start_dt = end_dt - timedelta(days=30)

    q = (
        db.query(
            func.date(JournalEntry.entry_date).label("day"),
            func.avg(JournalEntry.progress).label("avg_progress"),
            func.count(JournalEntry.id).label("count"),
        )
        .filter(
            JournalEntry.user_id == user.id,
            JournalEntry.entry_date.isnot(None),
            JournalEntry.entry_date >= start_dt.date(),
            JournalEntry.entry_date <= end_dt.date(),
        )
        .group_by(func.date(JournalEntry.entry_date))
        .order_by(func.date(JournalEntry.entry_date).asc())
    )
    rows = q.all()
    result = [
        {
            "day": r.day.isoformat() if hasattr(r.day, "isoformat") else str(r.day),
            "avg_progress": float(r.avg_progress)
            if r.avg_progress is not None
            else None,
            "count": int(r.count),
        }
        for r in rows
    ]
    return {"start": start_dt.isoformat(), "end": end_dt.isoformat(), "daily": result}


@router.get("/sleep/metric")
def sleep_metric(
    window: str | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return a simple sleep metric (latest completed entry or 7-day average)."""
    now = datetime.now(timezone.utc)
    days = 7 if (window and window.lower() in ("7d", "7", "7-day", "week")) else None

    if days is None:
        s = (
            db.query(SleepEntry)
            .filter(SleepEntry.user_id == user.id, SleepEntry.sleep_end.isnot(None))
            .order_by(SleepEntry.sleep_end.desc())
            .first()
        )
        if not s or not s.sleep_end or not s.sleep_start:
            return {"percent": None, "hours": None}
        dur = s.sleep_end - s.sleep_start
        hours = dur.total_seconds() / 3600.0
        percent = int(min(100, round((hours / 8.0) * 100)))
        return {"percent": percent, "hours": round(hours, 2), "window": "last", "count": 1}

    start = now - timedelta(days=days)
    rows = (
        db.query(SleepEntry)
        .filter(
            SleepEntry.user_id == user.id,
            SleepEntry.sleep_end.isnot(None),
            SleepEntry.sleep_end >= start,
        )
        .all()
    )
    valid = [
        r
        for r in rows
        if getattr(r, "sleep_start", None) and getattr(r, "sleep_end", None)
    ]
    if not valid:
        return {"percent": None, "hours": None, "window": f"last_{days}_days", "count": 0}
    total_seconds = sum(max(0.0, (r.sleep_end - r.sleep_start).total_seconds()) for r in valid)
    avg_hours = (total_seconds / len(valid)) / 3600.0
    percent = int(min(100, round((avg_hours / 8.0) * 100)))
    return {
        "percent": percent,
        "hours": round(avg_hours, 2),
        "window": f"last_{days}_days",
        "count": len(valid),
    }
