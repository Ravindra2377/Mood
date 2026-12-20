from datetime import datetime, timedelta, timezone
import hashlib
import secrets

from fastapi import APIRouter, Body, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.dependencies import get_current_user, get_locale
from app.limits import get_phone_key, limiter
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.schemas.user import (
    PasswordResetConfirm,
    PasswordResetRequest,
    Token,
    UserCreate,
    UserRead,
)
from app.services import security
from app.services.analytics import record_event
from app.services.email import send_email
from app.services.i18n import t_format
from app.services.sms import normalize_phone, sms

router = APIRouter()


def _issue_session_tokens(db: Session, user: User) -> tuple[str, str]:
    access_token = security.create_access_token(
        {"sub": str(user.id), "role": user.role}
    )
    refresh_plain = secrets.token_urlsafe(48)
    refresh_hash = hashlib.sha256(refresh_plain.encode("utf-8")).hexdigest()
    expires = datetime.now(timezone.utc) + timedelta(days=30)
    rt = RefreshToken(user_id=user.id, token_hash=refresh_hash, expires_at=expires)
    db.add(rt)
    db.commit()
    db.refresh(rt)
    return access_token, refresh_plain


@router.post("/signup", response_model=UserRead)
@limiter.limit("5/minute")
def signup(request: Request, user_in: UserCreate, db: Session = Depends(get_db)):
    """Create a new user."""
    existing = db.query(User).filter(User.email == user_in.email).first()
    if existing:
        if getattr(settings, "DEV_EMAIL_PREVIEW", False):
            return existing
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        email=user_in.email,
        hashed_password=security.hash_password(user_in.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    try:
        record_event("signup", user_id=user.id, props={"email": user_in.email})
    except Exception:
        pass
    return user


@router.post("/token", response_model=Token)
def token(
    form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)
):
    """Exchange username/password for an access token and issue a refresh token."""
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not security.verify_password(
        form_data.password, user.hashed_password
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials"
        )
    user.last_login = datetime.now(timezone.utc)
    db.add(user)
    db.commit()

    access_token, refresh_plain = _issue_session_tokens(db, user)
    try:
        record_event("login", user_id=user.id, props={"method": "password"})
    except Exception:
        pass
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "refresh_token": refresh_plain,
    }


@router.post("/password-reset/request")
@limiter.limit("3/minute")
def password_reset_request(
    request: Request,
    payload: PasswordResetRequest,
    locale: str = Depends(get_locale),
    db: Session = Depends(get_db),
):
    """Generate a password reset token and send it to the user's email."""
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        return {"status": "ok"}
    token_plain = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token_plain.encode("utf-8")).hexdigest()
    user.password_reset_token = token_hash
    user.password_reset_expires = datetime.now(timezone.utc) + timedelta(hours=1)
    db.add(user)
    db.commit()

    reset_link = f"https://example.com/reset-password?token={token_plain}"
    html = t_format(
        "password_reset_html", locale, email=user.email, reset_link=reset_link
    )
    text = t_format(
        "password_reset_text", locale, email=user.email, reset_link=reset_link
    )
    subject = t_format("password_reset_subject", locale)
    result = send_email(to=user.email, subject=subject, html_body=html, text_body=text)
    if settings.DEV_EMAIL_PREVIEW:
        return {"preview": result, "reset_link": reset_link}
    return {"status": "ok"}


@router.post("/password-reset/confirm")
@limiter.limit("3/minute")
def password_reset_confirm(
    request: Request,
    payload: PasswordResetConfirm,
    locale: str = Depends(get_locale),
    db: Session = Depends(get_db),
):
    token_hash = hashlib.sha256(payload.token.encode("utf-8")).hexdigest()
    user = db.query(User).filter(User.password_reset_token == token_hash).first()
    expires = user.password_reset_expires if user else None
    if expires is not None and expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if not user or not expires or expires < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Invalid or expired token")

    user.hashed_password = security.hash_password(payload.new_password)
    user.password_reset_token = None
    user.password_reset_expires = None
    db.add(user)
    db.commit()

    login_link = "https://example.com/login"
    html = t_format(
        "password_changed_html", locale, email=user.email, login_link=login_link
    )
    text = t_format(
        "password_changed_text", locale, email=user.email, login_link=login_link
    )
    subject = t_format("password_changed_subject", locale)
    result = send_email(to=user.email, subject=subject, html_body=html, text_body=text)
    if settings.DEV_EMAIL_PREVIEW:
        return {"preview": result}
    return {"status": "ok"}


@router.post("/refresh")
def refresh_token(payload: dict = Body(...), db: Session = Depends(get_db)):
    """Exchange a refresh token for a new access token and rotate the refresh token."""
    old_refresh_token = payload.get("old_refresh_token")
    if not old_refresh_token:
        raise HTTPException(status_code=400, detail="old_refresh_token required")
    h = hashlib.sha256(old_refresh_token.encode("utf-8")).hexdigest()
    rt = (
        db.query(RefreshToken)
        .filter(RefreshToken.token_hash == h, RefreshToken.revoked.is_(False))
        .first()
    )
    expiry = rt.expires_at if rt else None
    if expiry is not None and expiry.tzinfo is None:
        expiry = expiry.replace(tzinfo=timezone.utc)
    if not rt or expiry < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    user = db.query(User).filter(User.id == rt.user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid token")

    rt.revoked = True
    db.add(rt)
    access_token, new_plain = _issue_session_tokens(db, user)
    return {"access_token": access_token, "refresh_token": new_plain}


@router.post("/logout")
def logout(payload: dict = Body(...), db: Session = Depends(get_db)):
    """Revoke the given refresh token so it cannot be used again."""
    rt_plain = payload.get("refresh_token")
    if not rt_plain:
        return {"status": "ok"}
    h = hashlib.sha256(rt_plain.encode("utf-8")).hexdigest()
    rt = db.query(RefreshToken).filter(RefreshToken.token_hash == h).first()
    if rt:
        rt.revoked = True
        db.add(rt)
        db.commit()
    return {"status": "ok"}


@router.post("/verify")
def send_verification(
    email: str, locale: str = Depends(get_locale), db: Session = Depends(get_db)
):
    """Generate a verification token and send to user email."""
    user = db.query(User).filter(User.email == email).first()
    if not user:
        return {"status": "ok"}
    token_str = security.create_access_token({"sub": str(user.id)}, expires_delta=60)
    verify_link = f"https://example.com/verify?token={token_str}"
    html = t_format(
        "verify_account_html", locale, email=user.email, verify_link=verify_link
    )
    text = t_format(
        "verify_account_text", locale, email=user.email, verify_link=verify_link
    )
    subject = t_format("verify_account_subject", locale)
    result = send_email(to=user.email, subject=subject, html_body=html, text_body=text)
    if settings.DEV_EMAIL_PREVIEW:
        return {"preview": result, "verification_token": token_str}
    return {"status": "ok"}


@router.post("/verify/confirm")
def verify_confirm(token: str, db: Session = Depends(get_db)):
    payload = security.decode_access_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(status_code=400, detail="Invalid token")
    user_id = int(payload["sub"])
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=400, detail="User not found")
    user.is_verified = True
    db.add(user)
    db.commit()
    return {"status": "ok"}


@router.post("/login")
@limiter.limit("10/minute")
def login_json(
    request: Request, payload: dict = Body(...), db: Session = Depends(get_db)
):
    """JSON-based login accepting {email, password} or {username, password}."""
    email = payload.get("email") or payload.get("username")
    password = payload.get("password")
    if not email and payload.get("phone"):
        email = f"{payload.get('phone')}@example.com"
    if not email or not password:
        raise HTTPException(status_code=400, detail="email and password required")

    user = db.query(User).filter(User.email == email).first()
    if not user or not security.verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials"
        )
    user.last_login = datetime.now(timezone.utc)
    db.add(user)
    db.commit()

    access_token, refresh_plain = _issue_session_tokens(db, user)
    try:
        record_event("login", user_id=user.id, props={"method": "json"})
    except Exception:
        pass
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "refresh_token": refresh_plain,
        "user": {"id": user.id, "email": user.email},
    }


@router.get("/me", response_model=UserRead)
def me(current_user: User = Depends(get_current_user)):
    """Return current authenticated user."""
    return current_user


@router.post("/otp/request")
@limiter.limit("5 per 15 minutes", key_func=get_phone_key)
def otp_request(request: Request, payload: dict = Body(...)):
    """Send OTP via Twilio Verify or return preview in dev mode."""
    phone = payload.get("phone")
    if not phone:
        raise HTTPException(status_code=400, detail="phone required")
    try:
        normalized = normalize_phone(phone)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid phone number")
    try:
        return sms.send_otp(normalized)
    except Exception:
        raise HTTPException(status_code=500, detail="Failed to send verification code")


@router.post("/verify-otp")
@limiter.limit("10 per hour", key_func=get_phone_key)
def verify_otp(
    request: Request, payload: dict = Body(...), db: Session = Depends(get_db)
):
    """Verify OTP via Twilio Verify (or dev fallback) then create/login user and issue tokens."""
    phone = payload.get("phone")
    otp = payload.get("otp")
    if not phone or not otp:
        raise HTTPException(status_code=400, detail="phone and otp required")

    try:
        normalized = normalize_phone(phone)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid phone number")

    try:
        approved = sms.verify_otp(normalized, otp)
    except Exception:
        raise HTTPException(status_code=500, detail="Failed to verify code")

    if not approved:
        raise HTTPException(status_code=400, detail="Invalid OTP")

    email = f"{normalized}@example.com"
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            email=email,
            hashed_password=security.hash_password(secrets.token_urlsafe(16)),
            is_verified=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        try:
            record_event("signup", user_id=user.id, props={"method": "otp"})
        except Exception:
            pass

    access_token, refresh_plain = _issue_session_tokens(db, user)
    try:
        record_event("login", user_id=user.id, props={"method": "otp"})
    except Exception:
        pass
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "refresh_token": refresh_plain,
        "user": {"id": user.id, "email": user.email},
    }
