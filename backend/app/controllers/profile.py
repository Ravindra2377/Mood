import csv
from datetime import datetime, timedelta, timezone
import io

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models.consent_audit import ConsentAudit
from app.models.gamification import Achievement, PointsLedger, Streak
from app.models.profile import Profile
from app.models.user import User
from app.schemas.profile import ProfileRead, ProfileUpdate

router = APIRouter()


@router.get("/profile", response_model=ProfileRead)
def read_profile(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    user_id = current_user.id
    p = db.query(Profile).filter(Profile.user_id == user_id).first()
    if not p:
        p = Profile(user_id=user_id)
        db.add(p)
        db.commit()
        db.refresh(p)

    now = datetime.now(timezone.utc)
    last_dates = []
    s = db.query(Streak).filter(Streak.user_id == user_id).first()
    if s and s.last_active_at:
        last_dates.append(s.last_active_at)
    a = (
        db.query(Achievement)
        .filter(Achievement.user_id == user_id)
        .order_by(Achievement.created_at.desc())
        .first()
    )
    if a and a.created_at:
        last_dates.append(a.created_at)
    pl = (
        db.query(PointsLedger)
        .filter(PointsLedger.user_id == user_id)
        .order_by(PointsLedger.created_at.desc())
        .first()
    )
    if pl and pl.created_at:
        last_dates.append(pl.created_at)

    last_activity = max(last_dates) if last_dates else None
    new_status = "inactive"
    if last_activity:
        if last_activity.tzinfo is None:
            last_activity = last_activity.replace(tzinfo=timezone.utc)
        delta = now - last_activity
        if delta <= timedelta(days=7):
            new_status = "active"
        elif delta <= timedelta(days=30):
            new_status = "at_risk"

    if getattr(p, "engagement_status", None) != new_status:
        p.engagement_status = new_status
        db.add(p)
        db.commit()
        db.refresh(p)

    return p


@router.patch("/profile", response_model=ProfileRead)
def update_profile(
    payload: ProfileUpdate,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user_id = current_user.id
    p = db.query(Profile).filter(Profile.user_id == user_id).first()
    if not p:
        p = Profile(user_id=user_id)
        db.add(p)

    source_ip = request.client.host if request.client else None
    source_ua = request.headers.get("user-agent")

    if payload.display_name is not None:
        p.display_name = payload.display_name
    if payload.language is not None:
        p.language = payload.language
    if payload.timezone is not None:
        p.timezone = payload.timezone

    for field_name in ("consent_privacy", "notify_email", "notify_push", "notify_sms"):
        new_val = getattr(payload, field_name)
        if new_val is not None:
            old_val = getattr(p, field_name, None)
            if old_val != new_val:
                db.add(
                    ConsentAudit(
                        user_id=user_id,
                        field=field_name,
                        old_value=str(old_val),
                        new_value=str(new_val),
                        source_ip=source_ip,
                        source_ua=source_ua,
                    )
                )
            setattr(p, field_name, new_val)

    db.commit()
    db.refresh(p)
    return p


@router.get("/profile/audits")
def list_profile_audits(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    audits = (
        db.query(ConsentAudit)
        .filter(ConsentAudit.user_id == current_user.id)
        .order_by(ConsentAudit.changed_at.desc())
        .all()
    )
    return [
        {
            "id": a.id,
            "field": a.field,
            "old_value": a.old_value,
            "new_value": a.new_value,
            "changed_at": a.changed_at.isoformat() if a.changed_at else None,
            "source_ip": a.source_ip,
            "source_ua": a.source_ua,
        }
        for a in audits
    ]


@router.get("/profile/audits/export")
def export_profile_audits(
    format: str = "json",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Export consent audit history for the current user as JSON or CSV."""
    audits = (
        db.query(ConsentAudit)
        .filter(ConsentAudit.user_id == current_user.id)
        .order_by(ConsentAudit.changed_at.desc())
        .all()
    )
    rows = [
        {
            "id": a.id,
            "field": a.field,
            "old_value": a.old_value,
            "new_value": a.new_value,
            "changed_at": a.changed_at.isoformat() if a.changed_at else None,
            "source_ip": a.source_ip,
            "source_ua": a.source_ua,
        }
        for a in audits
    ]
    if format.lower() == "csv":
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(
            ["id", "field", "old_value", "new_value", "changed_at", "source_ip", "source_ua"]
        )
        for r in rows:
            writer.writerow(
                [
                    r["id"],
                    r["field"],
                    r["old_value"],
                    r["new_value"],
                    r["changed_at"],
                    r["source_ip"],
                    r["source_ua"],
                ]
            )
        return Response(
            content=output.getvalue(),
            media_type="text/csv",
            headers={"Content-Disposition": 'attachment; filename="consent_audits.csv"'},
        )
    return rows
