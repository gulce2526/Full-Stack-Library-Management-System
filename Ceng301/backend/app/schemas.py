from pydantic import BaseModel, EmailStr, Field, ConfigDict
from datetime import datetime
from typing import Optional


# ============= Role Schemas =============
class RoleBase(BaseModel):
    name: str


class RoleCreate(RoleBase):
    pass


class RoleResponse(RoleBase):
    model_config = ConfigDict(from_attributes=True)

    id: int


# ============= Author Schemas =============
class AuthorBase(BaseModel):
    name: str


class AuthorCreate(AuthorBase):
    pass


class AuthorResponse(AuthorBase):
    model_config = ConfigDict(from_attributes=True)

    id: int


# ============= Category Schemas =============
class CategoryBase(BaseModel):
    name: str


class CategoryCreate(CategoryBase):
    pass


class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)

    id: int


# ============= User Schemas =============
class UserBase(BaseModel):
    email: EmailStr
    name: str
    address: Optional[str] = None
    phone_num: Optional[str] = None


class UserCreate(UserBase):
    password: str


class UserUpdate(BaseModel):
    address: Optional[str] = None
    phone_num: Optional[str] = None


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role_id: int
    create_date: datetime
    is_deleted: bool


class UserWithRole(UserResponse):
    role: RoleResponse


class UserStats(BaseModel):
    """User statistics for dashboard"""
    active_rentals: int
    total_rentals: int
    overdue_rentals: int


# ============= Book Schemas =============
class BookBase(BaseModel):
    name: str
    author_id: int
    categorie_id: int
    stock: int
    available_count: int
    page_num: int
    release_date: int
    description: Optional[str] = None


class BookCreate(BookBase):
    """Schema for creating a book via Form data with file upload"""
    pass


class BookUpdate(BaseModel):
    name: Optional[str] = None
    author_id: Optional[int] = None
    categorie_id: Optional[int] = None
    stock: Optional[int] = None
    available_count: Optional[int] = None
    page_num: Optional[int] = None
    release_date: Optional[int] = None
    description: Optional[str] = None


class BookResponse(BookBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    image_url: Optional[str] = None
    total_rental_count: int
    create_date: datetime
    is_deleted: bool


class BookWithDetails(BookResponse):
    author: AuthorResponse
    category: CategoryResponse


# ============= Rent Schemas =============
class RentBase(BaseModel):
    book_id: int


class RentCreate(RentBase):
    pass


class RentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    book_id: int
    rent_start: datetime
    due_date: datetime
    return_date: Optional[datetime] = None
    is_returned: bool


class RentWithDetails(RentResponse):
    book: BookWithDetails
    user: UserWithRole


# ============= Auth Schemas =============
class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    email: Optional[str] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str
