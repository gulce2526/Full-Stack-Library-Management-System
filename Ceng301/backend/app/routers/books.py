from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from typing import List, Optional, Dict, Any
import os
import uuid
from psycopg2.errors import ForeignKeyViolation
import psycopg2
from app.database import get_db
from app.schemas import BookResponse, BookWithDetails, AuthorResponse, CategoryResponse
from app.core.dependencies import require_admin, get_current_active_user
from app.core.config import settings

router = APIRouter(prefix="/books", tags=["Books"])

async def save_upload_file(upload_file: UploadFile) -> str:
    """Save uploaded file and return the file path"""
    file_extension = os.path.splitext(upload_file.filename)[1]
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    with open(file_path, "wb") as buffer:
        content = await upload_file.read()
        buffer.write(content)
    return f"/static/images/{unique_filename}"

@router.post("/", response_model=BookResponse, status_code=status.HTTP_201_CREATED)
async def create_book(
    name: str = Form(...),
    author_id: int = Form(...),
    categorie_id: int = Form(...),
    stock: int = Form(...),
    available_count: int = Form(...),
    page_num: int = Form(...),
    release_date: int = Form(...),
    description: Optional[str] = Form(None),
    image: UploadFile = File(...),
    current_user: Dict[str, Any] = Depends(require_admin),
    cursor=Depends(get_db)
):
    # create books
    cursor.execute("SELECT id FROM authors WHERE id = %s", (author_id,))
    if not cursor.fetchone():
        raise HTTPException(status_code=404, detail=f"Author {author_id} not found")
        
    cursor.execute("SELECT id FROM categories WHERE id = %s", (categorie_id,))
    if not cursor.fetchone():
        raise HTTPException(status_code=404, detail=f"Category {categorie_id} not found")

    image_url = await save_upload_file(image)
    # new book adding
    try:
        cursor.execute(
            """
            INSERT INTO books (name, author_id, categorie_id, stock, available_count, page_num, release_date, description, image_url)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            RETURNING id, author_id, categorie_id, name, stock, available_count, page_num, release_date, description, image_url, total_rental_count, create_date, is_deleted
            """,
            (name, author_id, categorie_id, stock, available_count, page_num, release_date, description, image_url)
        )
        new_book = cursor.fetchone()
        return BookResponse(**new_book)
    except ForeignKeyViolation:
        raise HTTPException(status_code=400, detail="Invalid author_id or categorie_id")


@router.get("/", response_model=List[BookWithDetails])
def list_books(
    categorie_id: Optional[int] = None, 
    author_id: Optional[int] = None,
    search: Optional[str] = None,
    cursor=Depends(get_db)
):
    

   # filtering books
    where_clauses = ["COALESCE(b.is_deleted, FALSE) = FALSE"]
    params = []

    if categorie_id:
        where_clauses.append("b.categorie_id = %s") # Veritabanı sütun adıyla eşleşiyor
        params.append(categorie_id)

    if author_id:
        where_clauses.append("b.author_id = %s")
        params.append(author_id)

    if search:
        where_clauses.append("b.name ILIKE %s")
        params.append(f"%{search}%")

    where_clause = " AND ".join(where_clauses)

    
   
    query = f"""
        SELECT b.id, b.author_id, b.categorie_id, b.name, b.stock, b.available_count,
               b.page_num, b.release_date, b.description, b.image_url, b.total_rental_count,
               b.create_date, b.is_deleted,
               a.id as author_id_nested, a.name as author_name,
               c.id as category_id_nested, c.name as category_name
        FROM books b
        LEFT JOIN authors a ON b.author_id = a.id
        LEFT JOIN categories c ON b.categorie_id = c.id
        WHERE {where_clause}
    """
    
    
    print(f"DEBUG SQL: {query}")
    print(f"DEBUG PARAMS: {params}")

    cursor.execute(query, tuple(params))
    results = cursor.fetchall()
    
    print(f"DEBUG BULUNAN KAYIT: {len(results)}")

    books = []
    for row in results:
        # Eğer yazar veya kategori bulunamazsa (LEFT JOIN yüzünden), hata vermesin diye kontrol edildi.
        author_data = {"id": 0, "name": "Unknown"}
        if row["author_id_nested"]:
             author_data = {"id": row["author_id_nested"], "name": row["author_name"]}

        category_data = {"id": 0, "name": "Unknown"}
        if row["category_id_nested"]:
             category_data = {"id": row["category_id_nested"], "name": row["category_name"]}

        book_data = {
            "id": row["id"],
            "author_id": row["author_id"] if row["author_id"] else 0,
            "categorie_id": row["categorie_id"] if row["categorie_id"] else 0,
            "name": row["name"],
            "stock": row["stock"],
            "available_count": row["available_count"],
            "page_num": row["page_num"],
            "release_date": row["release_date"],
            "description": row["description"],
            "image_url": row["image_url"],
            "total_rental_count": row["total_rental_count"],
            "create_date": row["create_date"],
            "is_deleted": row["is_deleted"] if row["is_deleted"] is not None else False,
            "author": author_data,
            "category": category_data
        }
        books.append(BookWithDetails(**book_data))

    return books

#topten books
@router.get("/top-10", response_model=List[BookWithDetails])
def get_top_10_books(cursor=Depends(get_db)):
    cursor.execute(
        """
        SELECT b.id, b.author_id, b.categorie_id, b.name, b.stock, b.available_count,
               b.page_num, b.release_date, b.description, b.image_url, b.total_rental_count,
               b.create_date, b.is_deleted,
               a.id as author_id_nested, a.name as author_name,
               c.id as category_id_nested, c.name as category_name
        FROM books b
        LEFT JOIN authors a ON b.author_id = a.id
        LEFT JOIN categories c ON b.categorie_id = c.id
        WHERE COALESCE(b.is_deleted, FALSE) = FALSE
        ORDER BY b.total_rental_count DESC
        LIMIT 10
        """
    )
    results = cursor.fetchall()
    books = []
    for row in results:
        # Güvenli veri dönüştürme
        books.append(BookWithDetails(
            id=row["id"],
            author_id=row["author_id"],
            categorie_id=row["categorie_id"],
            name=row["name"],
            stock=row["stock"],
            available_count=row["available_count"],
            page_num=row["page_num"],
            release_date=row["release_date"],
            description=row["description"],
            image_url=row["image_url"],
            total_rental_count=row["total_rental_count"],
            create_date=row["create_date"],
            is_deleted=row["is_deleted"] if row["is_deleted"] is not None else False,
            author={"id": row["author_id_nested"] or 0, "name": row["author_name"] or "Unknown"},
            category={"id": row["category_id_nested"] or 0, "name": row["category_name"] or "Unknown"}
        ))
    return books


@router.get("/newest", response_model=List[BookWithDetails])
def get_newest_books(cursor=Depends(get_db)):
    cursor.execute(
        """
        SELECT b.id, b.author_id, b.categorie_id, b.name, b.stock, b.available_count,
               b.page_num, b.release_date, b.description, b.image_url, b.total_rental_count,
               b.create_date, b.is_deleted,
               a.id as author_id_nested, a.name as author_name,
               c.id as category_id_nested, c.name as category_name
        FROM books b
        LEFT JOIN authors a ON b.author_id = a.id
        LEFT JOIN categories c ON b.categorie_id = c.id
        WHERE COALESCE(b.is_deleted, FALSE) = FALSE
        ORDER BY b.create_date DESC
        LIMIT 10
        """
    )
    results = cursor.fetchall()
    books = []
    for row in results:
        books.append(BookWithDetails(
            id=row["id"],
            author_id=row["author_id"],
            categorie_id=row["categorie_id"],
            name=row["name"],
            stock=row["stock"],
            available_count=row["available_count"],
            page_num=row["page_num"],
            release_date=row["release_date"],
            description=row["description"],
            image_url=row["image_url"],
            total_rental_count=row["total_rental_count"],
            create_date=row["create_date"],
            is_deleted=row["is_deleted"] if row["is_deleted"] is not None else False,
            author={"id": row["author_id_nested"] or 0, "name": row["author_name"] or "Unknown"},
            category={"id": row["category_id_nested"] or 0, "name": row["category_name"] or "Unknown"}
        ))
    return books

#book details
@router.get("/{book_id}", response_model=BookWithDetails)
def get_book(book_id: int, cursor=Depends(get_db)):
    cursor.execute(
        """
        SELECT b.id, b.author_id, b.categorie_id, b.name, b.stock, b.available_count,
               b.page_num, b.release_date, b.description, b.image_url, b.total_rental_count,
               b.create_date, b.is_deleted,
               a.id as author_id_nested, a.name as author_name,
               c.id as category_id_nested, c.name as category_name
        FROM books b
        LEFT JOIN authors a ON b.author_id = a.id
        LEFT JOIN categories c ON b.categorie_id = c.id
        WHERE b.id = %s AND COALESCE(b.is_deleted, FALSE) = FALSE
        """,
        (book_id,)
    )
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Book not found")

    return BookWithDetails(
        id=row["id"],
        author_id=row["author_id"],
        categorie_id=row["categorie_id"],
        name=row["name"],
        stock=row["stock"],
        available_count=row["available_count"],
        page_num=row["page_num"],
        release_date=row["release_date"],
        description=row["description"],
        image_url=row["image_url"],
        total_rental_count=row["total_rental_count"],
        create_date=row["create_date"],
        is_deleted=row["is_deleted"] if row["is_deleted"] is not None else False,
        author={"id": row["author_id_nested"] or 0, "name": row["author_name"] or "Unknown"},
        category={"id": row["category_id_nested"] or 0, "name": row["category_name"] or "Unknown"}
    )

@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_book(book_id: int, current_user: Dict[str, Any] = Depends(require_admin), cursor=Depends(get_db)):
    cursor.execute("SELECT id FROM books WHERE id = %s", (book_id,))
    if not cursor.fetchone():
        raise HTTPException(status_code=404, detail="Book not found")
    cursor.execute("UPDATE books SET is_deleted = TRUE, delete_date = NOW() WHERE id = %s", (book_id,))
    return None