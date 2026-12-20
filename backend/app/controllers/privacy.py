import csv
import io
import logging

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session

from app.database import SessionLocal, get_db
from app.dependencies import get_current_user
from app.models.consent_audit import ConsentAudit
from app.models.journal_entry import JournalEntry
from app.models.mood_entry import MoodEntry
from app.models.profile import Profile
from app.models.user import User
from app.services.task_queue import enqueue

log = logging.getLogger("privacy")

router = APIRouter()


@router.get("/privacy/export")
def export_my_data(
    format: str = "json",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Export personal records (profile, moods, journals) for the requesting user."""
    uid = current_user.id
    user = db.query(User).filter(User.id == uid).first()
    profile = db.query(Profile).filter(Profile.user_id == uid).first()
    moods = db.query(MoodEntry).filter(MoodEntry.user_id == uid).all()
    journals = db.query(JournalEntry).filter(JournalEntry.user_id == uid).all()

    try:
        from app.services.crypto import decrypt_text

        for j in journals:
            if getattr(j, "content", None):
                j.content = decrypt_text(j.content)
    except Exception:
        log.exception("Failed to decrypt journals during export")

    payload = {
        "user": {"id": user.id, "email": user.email},
        "profile": {
            "language": getattr(profile, "language", None),
            "display_name": getattr(profile, "display_name", None),
        },
        "moods": [
            {
                "id": m.id,
                "score": m.score,
                "note": m.note,
                "created_at": m.created_at.isoformat() if m.created_at else None,
            }
            for m in moods
        ],
        "journals": [
            {
                "id": j.id,
                "title": j.title,
                "content": getattr(j, "content", None),
                "created_at": j.created_at.isoformat() if j.created_at else None,
            }
            for j in journals
        ],
    }

    if format.lower() == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["section", "id", "key", "value"])
        writer.writerow(["user", user.id, "email", user.email])
        for m in payload["moods"]:
            writer.writerow(["mood", m["id"], "score", m["score"]])
        for j in payload["journals"]:
            writer.writerow(["journal", j["id"], "title", j["title"]])
        return Response(
            content=output.getvalue(),
            media_type="text/csv",
            headers={"Content-Disposition": 'attachment; filename="data_export.csv"'},
        )
    return payload


def _do_delete_user_data(user_id: int):
    db = SessionLocal()
    try:
        db.query(JournalEntry).filter(JournalEntry.user_id == user_id).delete()
        db.query(MoodEntry).filter(MoodEntry.user_id == user_id).delete()
        db.query(Profile).filter(Profile.user_id == user_id).delete()
        u = db.query(User).filter(User.id == user_id).first()
        if u:
            u.email = f"deleted_user_{user_id}@example.com"
        db.commit()
    finally:
        db.close()


@router.post("/privacy/delete")
def delete_my_data(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Request deletion of user's personal data (executed asynchronously)."""
    audit = ConsentAudit(
        user_id=current_user.id,
        field="data_deletion_requested",
        old_value="False",
        new_value="True",
        source_ip=request.client.host if request.client else None,
        source_ua=request.headers.get("user-agent"),
    )
    db.add(audit)
    db.commit()

    enqueue(_do_delete_user_data, current_user.id)
    return Response(status_code=202)
