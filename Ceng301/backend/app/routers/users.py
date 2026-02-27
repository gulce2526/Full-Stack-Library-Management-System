from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Dict, Any
from datetime import datetime
from app.database import get_db
from app.schemas import UserResponse, UserUpdate, UserWithRole, UserStats, RoleResponse
from app.core.dependencies import get_current_active_user, require_admin

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=UserWithRole)
def get_current_user_profile(
    current_user: Dict[str, Any] = Depends(get_current_active_user),
    cursor=Depends(get_db)
):
    """Get current user's profile"""

    cursor.execute(
        """
        SELECT u.id, u.role_id, u.email, u.name, u.address, u.phone_num, u.create_date, u.is_deleted,
               r.id as role_id_nested, r.name as role_name
        FROM users u
        JOIN roles r ON u.role_id = r.id
        WHERE u.id = %s
        """,
        (current_user["id"],)
    )
    result = cursor.fetchone()

    if not result:
        raise HTTPException(status_code=404, detail="User not found")

    # Construct nested structure for UserWithRole
    user_data = {
        "id": result["id"],
        "role_id": result["role_id"],
        "email": result["email"],
        "name": result["name"],
        "address": result["address"],
        "phone_num": result["phone_num"],
        "create_date": result["create_date"],
        "is_deleted": result["is_deleted"],
        "role": {
            "id": result["role_id_nested"],
            "name": result["role_name"]
        }
    }

    return UserWithRole(**user_data)


@router.get("/me/stats", response_model=UserStats)
def get_current_user_stats(
    current_user: Dict[str, Any] = Depends(get_current_active_user),
    cursor=Depends(get_db)
):
    """Get current user's rental statistics"""

    # Count active rentals (not returned)
    cursor.execute(
        "SELECT COUNT(id) as count FROM rents WHERE user_id = %s AND is_returned = FALSE",
        (current_user["id"],)
    )
    active_rentals = cursor.fetchone()["count"] or 0

    # Count total rentals
    cursor.execute(
        "SELECT COUNT(id) as count FROM rents WHERE user_id = %s",
        (current_user["id"],)
    )
    total_rentals = cursor.fetchone()["count"] or 0

    # Count overdue rentals (active and past due date)
    cursor.execute(
        "SELECT COUNT(id) as count FROM rents WHERE user_id = %s AND is_returned = FALSE AND due_date < NOW()",
        (current_user["id"],)
    )
    overdue_rentals = cursor.fetchone()["count"] or 0

    return UserStats(
        active_rentals=active_rentals,
        total_rentals=total_rentals,
        overdue_rentals=overdue_rentals
    )


@router.put("/me", response_model=UserResponse)
def update_current_user(
    user_update: UserUpdate,
    current_user: Dict[str, Any] = Depends(get_current_active_user),
    cursor=Depends(get_db)
):
    """Update user's profile (only address and phone_num)"""

    # Build dynamic UPDATE query based on provided fields
    update_fields = []
    params = []

    if user_update.address is not None:
        update_fields.append("address = %s")
        params.append(user_update.address)

    if user_update.phone_num is not None:
        update_fields.append("phone_num = %s")
        params.append(user_update.phone_num)

    if not update_fields:
        # Nothing to update, return current user
        cursor.execute(
            "SELECT id, role_id, email, name, address, phone_num, create_date, is_deleted FROM users WHERE id = %s",
            (current_user["id"],)
        )
        return UserResponse(**cursor.fetchone())

    # Add user_id to params
    params.append(current_user["id"])

    cursor.execute(
        f"""
        UPDATE users
        SET {', '.join(update_fields)}
        WHERE id = %s
        RETURNING id, role_id, email, name, address, phone_num, create_date, is_deleted
        """,
        tuple(params)
    )
    updated_user = cursor.fetchone()

    return UserResponse(**updated_user)


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def delete_current_user(
    current_user: Dict[str, Any] = Depends(get_current_active_user),
    cursor=Depends(get_db)
):
    """Soft delete current user's account"""

    cursor.execute(
        """
        UPDATE users
        SET is_deleted = TRUE, delete_date = NOW()
        WHERE id = %s
        """,
        (current_user["id"],)
    )

    return None


@router.get("/", response_model=List[UserWithRole])
def get_all_users(
    current_user: Dict[str, Any] = Depends(require_admin),
    cursor=Depends(get_db)
):
    """Get all users (Admin only)"""

    cursor.execute(
        """
        SELECT u.id, u.role_id, u.email, u.name, u.address, u.phone_num, u.create_date, u.is_deleted,
               r.id as role_id_nested, r.name as role_name
        FROM users u
        JOIN roles r ON u.role_id = r.id
        WHERE u.is_deleted = FALSE
        """
    )
    results = cursor.fetchall()

    # Convert to UserWithRole models
    users = []
    for row in results:
        user_data = {
            "id": row["id"],
            "role_id": row["role_id"],
            "email": row["email"],
            "name": row["name"],
            "address": row["address"],
            "phone_num": row["phone_num"],
            "create_date": row["create_date"],
            "is_deleted": row["is_deleted"],
            "role": {
                "id": row["role_id_nested"],
                "name": row["role_name"]
            }
        }
        users.append(UserWithRole(**user_data))

    return users


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: int,
    current_user: Dict[str, Any] = Depends(require_admin),
    cursor=Depends(get_db)
):
    """Soft delete a user (Admin only)"""

    # Check if user exists
    cursor.execute(
        "SELECT id FROM users WHERE id = %s",
        (user_id,)
    )
    user = cursor.fetchone()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    # Soft delete
    cursor.execute(
        """
        UPDATE users
        SET is_deleted = TRUE, delete_date = NOW()
        WHERE id = %s
        """,
        (user_id,)
    )

    return None
