from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from app.database import get_db
from app.core.security import decode_access_token
from typing import Dict, Any

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def get_current_user(
    token: str = Depends(oauth2_scheme),
    cursor=Depends(get_db)
) -> Dict[str, Any]:
    """Get the current authenticated user"""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    email = decode_access_token(token)
    if email is None:
        raise credentials_exception

    cursor.execute(
        "SELECT id, role_id, email, name, address, phone_num, create_date, is_deleted FROM users WHERE email = %s AND is_deleted = FALSE",
        (email,)
    )
    user = cursor.fetchone()

    if user is None:
        raise credentials_exception

    return dict(user)


def get_current_active_user(
    current_user: Dict[str, Any] = Depends(get_current_user)
) -> Dict[str, Any]:
    """Get the current active (non-deleted) user"""
    if current_user.get("is_deleted", False):
        raise HTTPException(status_code=400, detail="Inactive user")
    return current_user


def require_admin(
    current_user: Dict[str, Any] = Depends(get_current_active_user)
) -> Dict[str, Any]:
    """Require the current user to be an admin"""
    if current_user.get("role_id") != 1:  # Assuming role_id 1 is admin
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    return current_user
