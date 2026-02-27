from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Dict, Any
from datetime import datetime, timedelta
import psycopg2
from psycopg2.errors import RaiseException  # <--- vital for catching Stored Procedure errors
from app.database import get_db
from app.schemas import RentCreate, RentResponse, RentWithDetails, BookWithDetails, UserWithRole, AuthorResponse, CategoryResponse, RoleResponse
from app.core.dependencies import get_current_active_user, require_admin

router = APIRouter(prefix="/rentals", tags=["Rentals"])


@router.post("/", response_model=RentResponse, status_code=status.HTTP_201_CREATED)
def create_rental(
    rental_data: RentCreate,
    current_user: Dict[str, Any] = Depends(get_current_active_user),
    cursor=Depends(get_db)
):
    """
    Create a new rental (rent a book).
    Uses the 'rent_book' Stored Procedure to ensure data integrity
    and satisfy CENG 301 PROJECT GUIDELINES!!!
    """

    # 1. Calculate the Due Date (14 days from now)
    now = datetime.utcnow()
    due_date = now + timedelta(days=14)

    try:
        # ========================================================
        # MODIFIED: CALL STORED PROCEDURE
        # Instead of manually checking stock and updating tables,
        # we let the Database handle it.
        # ========================================================
        cursor.execute(
            "CALL rent_book(%s, %s, %s)",
            (current_user["id"], rental_data.book_id, due_date)
        )
        
        # 2. Retrieve the newly created rental
       
        cursor.execute(
            """
            SELECT id, user_id, book_id, rent_start, due_date, return_date, is_returned
            FROM rents
            WHERE user_id = %s AND book_id = %s AND is_returned = FALSE
            ORDER BY rent_start DESC
            LIMIT 1
            """,
            (current_user["id"], rental_data.book_id)
        )
        new_rental = cursor.fetchone()
        
        if not new_rental:
            raise HTTPException(status_code=500, detail="Rental created but not returned by database")

        return RentResponse(**new_rental)

    except RaiseException as e:
        # This catches the "RAISE EXCEPTION" from your SQL Stored Procedure
        # Example message: "Book is out of stock (ID: 5)"
        error_msg = str(e).split('\n')[0]  # Clean up the PostgreSQL error format
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=error_msg
        )
    except psycopg2.Error as e:
        # Catch any other database errors
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error: {str(e)}"
        )


@router.post("/{rental_id}/return", response_model=RentResponse)
def return_rental(
    rental_id: int,
    current_user: Dict[str, Any] = Depends(get_current_active_user),
    cursor=Depends(get_db)
):
    """Return a rented book"""

    # return book
    cursor.execute(
        "SELECT id, user_id, book_id, is_returned FROM rents WHERE id = %s",
        (rental_id,)
    )
    rental = cursor.fetchone()

    if not rental:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Rental not found"
        )

    # Check if rental belongs to current user (unless admin)
    if rental["user_id"] != current_user["id"] and current_user["role_id"] != 1:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only return your own rentals"
        )

    # Check if already returned
    if rental["is_returned"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Book already returned"
        )

    # Increase book available count
    cursor.execute(
        """
        UPDATE books
        SET available_count = available_count + 1
        WHERE id = %s
        """,
        (rental["book_id"],)
    )

    # Update rental
   
    cursor.execute(
        """
        UPDATE rents
        SET return_date = NOW(), is_returned = TRUE
        WHERE id = %s
        RETURNING id, user_id, book_id, rent_start, due_date, return_date, is_returned
        """,
        (rental_id,)
    )
    updated_rental = cursor.fetchone()

    return RentResponse(**updated_rental)


@router.get("/my-rentals", response_model=List[RentWithDetails])
def get_my_rentals(
    current_user: Dict[str, Any] = Depends(get_current_active_user),
    cursor=Depends(get_db)
):
    #all rentals for user 
    # This query uses efficient JOINS, which is good for the "Efficient Method" guideline.
    cursor.execute(
        """
        SELECT r.id, r.user_id, r.book_id, r.rent_start, r.due_date, r.return_date, r.is_returned,
               b.id as book_id_nested, b.author_id, b.categorie_id, b.name as book_name,
               b.stock, b.available_count, b.page_num, b.release_date, b.description,
               b.image_url, b.total_rental_count, b.create_date as book_create_date, b.is_deleted as book_is_deleted,
               a.id as author_id_nested, a.name as author_name,
               c.id as category_id_nested, c.name as category_name,
               u.id as user_id_nested, u.role_id, u.email, u.name as user_name,
               u.address, u.phone_num, u.create_date as user_create_date, u.is_deleted as user_is_deleted,
               role.id as role_id_nested, role.name as role_name
        FROM rents r
        JOIN books b ON r.book_id = b.id
        JOIN authors a ON b.author_id = a.id
        JOIN categories c ON b.categorie_id = c.id
        JOIN users u ON r.user_id = u.id
        JOIN roles role ON u.role_id = role.id
        WHERE r.user_id = %s
        ORDER BY r.rent_start DESC
        """,
        (current_user["id"],)
    )
    results = cursor.fetchall()

    return _build_rent_with_details_list(results)


@router.get("/active", response_model=List[RentWithDetails])
def get_active_rentals(
    current_user: Dict[str, Any] = Depends(get_current_active_user),
    cursor=Depends(get_db)
):
    #Get active rentals for the current user

    cursor.execute(
        """
        SELECT r.id, r.user_id, r.book_id, r.rent_start, r.due_date, r.return_date, r.is_returned,
               b.id as book_id_nested, b.author_id, b.categorie_id, b.name as book_name,
               b.stock, b.available_count, b.page_num, b.release_date, b.description,
               b.image_url, b.total_rental_count, b.create_date as book_create_date, b.is_deleted as book_is_deleted,
               a.id as author_id_nested, a.name as author_name,
               c.id as category_id_nested, c.name as category_name,
               u.id as user_id_nested, u.role_id, u.email, u.name as user_name,
               u.address, u.phone_num, u.create_date as user_create_date, u.is_deleted as user_is_deleted,
               role.id as role_id_nested, role.name as role_name
        FROM rents r
        JOIN books b ON r.book_id = b.id
        JOIN authors a ON b.author_id = a.id
        JOIN categories c ON b.categorie_id = c.id
        JOIN users u ON r.user_id = u.id
        JOIN roles role ON u.role_id = role.id
        WHERE r.user_id = %s AND r.is_returned = FALSE
        ORDER BY r.rent_start DESC
        """,
        (current_user["id"],)
    )
    results = cursor.fetchall()

    return _build_rent_with_details_list(results)


@router.get("/all", response_model=List[RentWithDetails])
def get_all_rentals(
    current_user: Dict[str, Any] = Depends(require_admin),
    cursor=Depends(get_db)
):
    """Get all rentals (Admin only)"""

    cursor.execute(
        """
        SELECT r.id, r.user_id, r.book_id, r.rent_start, r.due_date, r.return_date, r.is_returned,
               b.id as book_id_nested, b.author_id, b.categorie_id, b.name as book_name,
               b.stock, b.available_count, b.page_num, b.release_date, b.description,
               b.image_url, b.total_rental_count, b.create_date as book_create_date, b.is_deleted as book_is_deleted,
               a.id as author_id_nested, a.name as author_name,
               c.id as category_id_nested, c.name as category_name,
               u.id as user_id_nested, u.role_id, u.email, u.name as user_name,
               u.address, u.phone_num, u.create_date as user_create_date, u.is_deleted as user_is_deleted,
               role.id as role_id_nested, role.name as role_name
        FROM rents r
        JOIN books b ON r.book_id = b.id
        JOIN authors a ON b.author_id = a.id
        JOIN categories c ON b.categorie_id = c.id
        JOIN users u ON r.user_id = u.id
        JOIN roles role ON u.role_id = role.id
        ORDER BY r.rent_start DESC
        """
    )
    results = cursor.fetchall()

    return _build_rent_with_details_list(results)


def _build_rent_with_details_list(results: List[Dict]) -> List[RentWithDetails]:
    """Helper function to build RentWithDetails models from query results"""
    rentals = []
    for row in results:
        rental_data = {
            "id": row["id"],
            "user_id": row["user_id"],
            "book_id": row["book_id"],
            "rent_start": row["rent_start"],
            "due_date": row["due_date"],
            "return_date": row["return_date"],
            "is_returned": row["is_returned"],
            "book": {
                "id": row["book_id_nested"],
                "author_id": row["author_id"],
                "categorie_id": row["categorie_id"],
                "name": row["book_name"],
                "stock": row["stock"],
                "available_count": row["available_count"],
                "page_num": row["page_num"],
                "release_date": row["release_date"],
                "description": row["description"],
                "image_url": row["image_url"],
                "total_rental_count": row["total_rental_count"],
                "create_date": row["book_create_date"],
                "is_deleted": row["book_is_deleted"],
                "author": {
                    "id": row["author_id_nested"],
                    "name": row["author_name"]
                },
                "category": {
                    "id": row["category_id_nested"],
                    "name": row["category_name"]
                }
            },
            "user": {
                "id": row["user_id_nested"],
                "role_id": row["role_id"],
                "email": row["email"],
                "name": row["user_name"],
                "address": row["address"],
                "phone_num": row["phone_num"],
                "create_date": row["user_create_date"],
                "is_deleted": row["user_is_deleted"],
                "role": {
                    "id": row["role_id_nested"],
                    "name": row["role_name"]
                }
            }
        }
        rentals.append(RentWithDetails(**rental_data))
    return rentals