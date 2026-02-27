from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from psycopg2.errors import ForeignKeyViolation
import psycopg2
from app.database import get_db
from app.schemas import AuthorResponse, AuthorCreate
from app.core.dependencies import require_admin

router = APIRouter(prefix="/authors", tags=["authors"])


@router.get("", response_model=List[AuthorResponse])
def get_all_authors(cursor=Depends(get_db)):
    """
    Get all authors (Public endpoint).
    """
    cursor.execute("SELECT id, name FROM authors")
    authors = cursor.fetchall()
    return [AuthorResponse(**author) for author in authors]


@router.post("", response_model=AuthorResponse, status_code=status.HTTP_201_CREATED)
def create_author(
    author_data: AuthorCreate,
    current_user: Dict[str, Any] = Depends(require_admin),
    cursor=Depends(get_db)
):
    """
    Create a new author (Admin only).
    """
    # Check if author with same name already exists
    cursor.execute(
        "SELECT id FROM authors WHERE name = %s",
        (author_data.name,)
    )
    existing_author = cursor.fetchone()

    if existing_author:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Author with this name already exists",
        )

    # Create new author with RETURNING *
    cursor.execute(
        "INSERT INTO authors (name) VALUES (%s) RETURNING id, name",
        (author_data.name,)
    )
    new_author = cursor.fetchone()

    return AuthorResponse(**new_author)


@router.delete("/{author_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_author(
    author_id: int,
    current_user: Dict[str, Any] = Depends(require_admin),
    cursor=Depends(get_db)
):
    """
    Delete an author (Admin only).
    """
    # Check if author exists
    cursor.execute(
        "SELECT id FROM authors WHERE id = %s",
        (author_id,)
    )
    author = cursor.fetchone()

    if not author:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Author not found",
        )

    # Check if author has books
    cursor.execute(
        "SELECT COUNT(*) as count FROM books WHERE author_id = %s",
        (author_id,)
    )
    book_count = cursor.fetchone()["count"]

    if book_count > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete author with existing books",
        )

    # Delete author
    try:
        cursor.execute("DELETE FROM authors WHERE id = %s", (author_id,))
    except ForeignKeyViolation:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete author with existing books",
        )

    return None
