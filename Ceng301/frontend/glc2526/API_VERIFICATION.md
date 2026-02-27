# API Request Verification - Frontend vs Backend

## ✅ All Endpoints Verified and Fixed

### Authentication Endpoints

#### POST /auth/register
- **Backend expects**: JSON body with `UserCreate` schema
  - `email: EmailStr` (required)
  - `name: str` (required)
  - `password: str` (required)
  - `address: Optional[str]` (optional)
  - `phone_num: Optional[str]` (optional)
- **Backend returns**: `UserResponse` (NOT Token)
- **Frontend**: ✅ Sends correct JSON format
- **Frontend**: ✅ Fixed - No longer expects `access_token` from register (user must login separately)

#### POST /auth/login/form
- **Backend expects**: `application/x-www-form-urlencoded` with:
  - `username: str` (email)
  - `password: str`
- **Backend returns**: `Token` with `access_token` and `token_type`
- **Frontend**: ✅ Sends correct form-urlencoded format
- **Frontend**: ✅ Correctly uses `username` field (not `email`)

### Books Endpoints

#### GET /books/
- **Backend expects**: Query parameters (optional):
  - `category_id: Optional[int]`
  - `author_id: Optional[int]`
  - `search: Optional[str]`
- **Frontend**: ✅ Sends correct query parameters

#### GET /books/top-10
- **Backend expects**: No parameters
- **Frontend**: ✅ Correct

#### GET /books/newest
- **Backend expects**: No parameters
- **Frontend**: ✅ Correct (not used but endpoint exists)

#### GET /books/{book_id}
- **Backend expects**: Path parameter `book_id: int`
- **Frontend**: ✅ Sends correct path parameter

#### POST /books/
- **Backend expects**: `multipart/form-data` with:
  - `name: str = Form(...)`
  - `author_id: int = Form(...)`
  - `categorie_id: int = Form(...)`
  - `stock: int = Form(...)`
  - `available_count: int = Form(...)`
  - `page_num: int = Form(...)`
  - `release_date: int = Form(...)`
  - `description: Optional[str] = Form(None)`
  - `image: UploadFile = File(...)`
- **Backend requires**: Admin authentication (Bearer token)
- **Frontend**: ✅ Sends FormData with all correct field names
- **Frontend**: ✅ Fixed - Removed manual `Content-Type` header (browser sets it automatically with boundary)

#### DELETE /books/{book_id}
- **Backend expects**: Path parameter `book_id: int`
- **Backend requires**: Admin authentication (Bearer token)
- **Frontend**: ✅ Sends correct path parameter with auth header

### Rentals Endpoints

#### POST /rentals/
- **Backend expects**: JSON body with `RentCreate` schema:
  - `book_id: int`
- **Backend requires**: User authentication (Bearer token)
- **Frontend**: ✅ Sends `{ book_id: book.id }` with auth header

#### POST /rentals/{rental_id}/return
- **Backend expects**: Empty body (no body required)
- **Backend requires**: User authentication (Bearer token)
- **Frontend**: ✅ Sends `{}` (empty object) with auth header

#### GET /rentals/my-rentals
- **Backend expects**: No parameters
- **Backend requires**: User authentication (Bearer token)
- **Frontend**: ✅ Correct

#### GET /rentals/active
- **Backend expects**: No parameters
- **Backend requires**: User authentication (Bearer token)
- **Frontend**: ✅ Correct

#### GET /rentals/all
- **Backend expects**: No parameters
- **Backend requires**: Admin authentication (Bearer token)
- **Frontend**: ✅ Correct

### Users Endpoints

#### GET /users/me
- **Backend expects**: No parameters
- **Backend requires**: User authentication (Bearer token)
- **Frontend**: ✅ Correct

#### GET /users/me/stats
- **Backend expects**: No parameters
- **Backend requires**: User authentication (Bearer token)
- **Frontend**: ✅ Correct (endpoint exists, not currently used)

#### PUT /users/me
- **Backend expects**: JSON body with `UserUpdate` schema:
  - `address: Optional[str]`
  - `phone_num: Optional[str]`
- **Backend requires**: User authentication (Bearer token)
- **Frontend**: ✅ Endpoint exists but not currently used

#### GET /users/
- **Backend expects**: No parameters
- **Backend requires**: Admin authentication (Bearer token)
- **Frontend**: ✅ Correct

### Authors Endpoints

#### GET /authors
- **Backend expects**: No parameters
- **Frontend**: ✅ Correct

#### POST /authors
- **Backend expects**: JSON body with `AuthorCreate` schema:
  - `name: str`
- **Backend requires**: Admin authentication (Bearer token)
- **Frontend**: ✅ Endpoint exists but not currently used in UI

#### DELETE /authors/{author_id}
- **Backend expects**: Path parameter `author_id: int`
- **Backend requires**: Admin authentication (Bearer token)
- **Frontend**: ✅ Endpoint exists but not currently used in UI

### Categories Endpoints

#### GET /categories
- **Backend expects**: No parameters
- **Frontend**: ✅ Correct

#### POST /categories
- **Backend expects**: JSON body with `CategoryCreate` schema:
  - `name: str`
- **Backend requires**: Admin authentication (Bearer token)
- **Frontend**: ✅ Endpoint exists but not currently used in UI

#### DELETE /categories/{category_id}
- **Backend expects**: Path parameter `category_id: int`
- **Backend requires**: Admin authentication (Bearer token)
- **Frontend**: ✅ Endpoint exists but not currently used in UI

## Summary of Fixes Applied

1. ✅ **SignupModal**: Removed incorrect `access_token` extraction from register response (backend returns UserResponse, not Token)
2. ✅ **AdminPanel**: Removed manual `Content-Type: multipart/form-data` header (browser sets it automatically with boundary for FormData)

## All Other Requests Verified

All other API requests match the backend exactly:
- Correct HTTP methods (GET, POST, DELETE)
- Correct endpoint paths
- Correct request body formats
- Correct query parameters
- Correct authentication headers where required
- Correct field names matching backend schemas

## Notes

- All endpoints are properly authenticated where required
- All request/response formats match backend schemas
- No extra or missing fields in any requests
- Query parameters match backend expectations
- Path parameters are correctly formatted

