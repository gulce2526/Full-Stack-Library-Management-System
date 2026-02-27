from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from psycopg2.errors import ForeignKeyViolation
import psycopg2
from app.database import get_db
from app.schemas import CategoryResponse, CategoryCreate
from app.core.dependencies import require_admin

router = APIRouter(prefix="/categories", tags=["categories"])


@router.get("", response_model=List[CategoryResponse])
def get_all_categories(cursor=Depends(get_db)):
    """
    Get all categories (Public endpoint).
    """
    cursor.execute("SELECT id, name FROM categories")
    categories = cursor.fetchall()
    return [CategoryResponse(**category) for category in categories]


@router.post("", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(
    category_data: CategoryCreate,
    current_user: Dict[str, Any] = Depends(require_admin),
    cursor=Depends(get_db)
):
    """
    Create a new category (Admin only).
    """
    # Check if category with same name already exists
    cursor.execute(
        "SELECT id FROM categories WHERE name = %s",
        (category_data.name,)
    )
    existing_category = cursor.fetchone()

    if existing_category:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Category with this name already exists",
        )

    # Create new category with RETURNING *
    cursor.execute(
        "INSERT INTO categories (name) VALUES (%s) RETURNING id, name",
        (category_data.name,)
    )
    new_category = cursor.fetchone()

    return CategoryResponse(**new_category)


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: int,
    current_user: Dict[str, Any] = Depends(require_admin),
    cursor=Depends(get_db)
):
    """
    Delete a category (Admin only).
    """
    # Check if category exists
    cursor.execute(
        "SELECT id FROM categories WHERE id = %s",
        (category_id,)
    )
    category = cursor.fetchone()

    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Category not found",
        )

    # Check if category has books
    cursor.execute(
        "SELECT COUNT(*) as count FROM books WHERE categorie_id = %s",
        (category_id,)
    )
    book_count = cursor.fetchone()["count"]

    if book_count > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete category with existing books",
        )

    # Delete category
    try:
        cursor.execute("DELETE FROM categories WHERE id = %s", (category_id,))
    except ForeignKeyViolation:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete category with existing books",
        )

    return None
