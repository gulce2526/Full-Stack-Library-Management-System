# Ceng301 Library Management System - Backend Setup

## Project Structure

```
Ceng301/
├── app/
│   ├── __init__.py
│   ├── main.py                 # FastAPI application entry point
│   ├── database.py             # Database configuration and session
│   ├── models.py               # SQLAlchemy models
│   ├── schemas.py              # Pydantic schemas
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py           # Application settings
│   │   ├── security.py         # Password hashing and JWT
│   │   └── dependencies.py     # Auth dependencies
│   └── routers/
│       ├── __init__.py
│       ├── auth.py             # Authentication endpoints
│       ├── books.py            # Book management endpoints
│       ├── rentals.py          # Rental management endpoints
│       └── users.py            # User management endpoints
├── static/
│   └── images/                 # Book cover images
├── .env.example                # Environment variables template
├── .gitignore
├── requirements.txt            # Python dependencies
└── init_db.py                  # Database initialization script
```

## Installation

### 1. Create Virtual Environment

```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Database Setup

Create a PostgreSQL database:

```bash
createdb ceng301
```

Or using psql:

```sql
CREATE DATABASE ceng301;
```

### 4. Environment Configuration

Copy `.env.example` to `.env` and update the values:

```bash
cp .env.example .env
```

Update `DATABASE_URL` in `.env`:

```
DATABASE_URL=postgresql+asyncpg://your_user:your_password@localhost/ceng301
```

### 5. Initialize Database

Run the initialization script to create tables and seed data:

```bash
python init_db.py
```

This will create:
- Database tables
- Admin and User roles
- Default admin account (admin@ceng301.com / admin123)
- Sample authors and categories

## Running the Application

```bash
uvicorn app.main:app --reload
```

The API will be available at:
- API: http://localhost:8000
- Interactive Docs (Swagger): http://localhost:8000/docs
- Alternative Docs (ReDoc): http://localhost:8000/redoc

## API Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login (returns JWT token)
- `POST /auth/login/form` - OAuth2 form login (for Swagger UI)

### Books
- `POST /books` - Create book (Admin only, with image upload)
- `GET /books` - List books (with filters: category_id, author_id, search)
- `GET /books/top-10` - Top 10 most rented books
- `GET /books/newest` - 10 newest books
- `GET /books/{id}` - Get single book
- `DELETE /books/{id}` - Delete book (Admin only)

### Rentals
- `POST /rentals` - Rent a book
- `POST /rentals/{id}/return` - Return a book
- `GET /rentals/my-rentals` - Get user's rental history
- `GET /rentals/active` - Get active rentals
- `GET /rentals/all` - Get all rentals (Admin only)

### Users
- `GET /users/me` - Get current user profile
- `PUT /users/me` - Update profile (address, phone only)
- `DELETE /users/me` - Delete account
- `GET /users` - List all users (Admin only)
- `DELETE /users/{id}` - Delete user (Admin only)

## Key Features

### Authentication
- JWT-based authentication
- OAuth2 with Password Bearer
- Role-based access control (Admin/User)

### Book Management
- Image upload for book covers
- Static file serving for images
- Filtering by category, author, and name
- Soft delete support

### Rental System
- Automatic availability tracking
- 14-day rental period
- Rental count tracking
- Prevent duplicate active rentals

### User Management
- Profile updates (limited fields)
- Soft delete for users
- Admin user management

## Database Schema

### Tables
1. **roles** - User roles (admin, user)
2. **authors** - Book authors
3. **categories** - Book categories
4. **users** - User accounts
5. **books** - Book catalog
6. **rents** - Rental records

### Relationships
- User → Role (many-to-one)
- Book → Author (many-to-one)
- Book → Category (many-to-one)
- Rent → User (many-to-one)
- Rent → Book (many-to-one)

## Testing with Swagger UI

1. Go to http://localhost:8000/docs
2. Login using the "Authorize" button:
   - Username: admin@ceng301.com
   - Password: admin123
3. The JWT token will be automatically included in subsequent requests

## Creating a Book (with Image Upload)

Using curl:

```bash
curl -X POST "http://localhost:8000/books" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "name=1984" \
  -F "author_id=1" \
  -F "categorie_id=1" \
  -F "stock=10" \
  -F "available_count=10" \
  -F "page_num=328" \
  -F "release_date=1949" \
  -F "description=A dystopian novel" \
  -F "image=@/path/to/book_cover.jpg"
```

## Production Considerations

1. **Security**
   - Change `SECRET_KEY` in production
   - Update CORS origins to specific domains
   - Use environment variables for all sensitive data
   - Enable HTTPS

2. **Database**
   - Use connection pooling
   - Enable SSL for database connections
   - Regular backups

3. **File Storage**
   - Consider using cloud storage (S3, etc.) for images
   - Implement file size limits
   - Add image validation

4. **Performance**
   - Add database indexes
   - Implement caching
   - Use CDN for static files

## Troubleshooting

### Database Connection Error
- Check PostgreSQL is running
- Verify DATABASE_URL in .env
- Ensure database exists

### Import Errors
- Activate virtual environment
- Install all requirements: `pip install -r requirements.txt`

### File Upload Issues
- Check `static/images` directory exists
- Verify write permissions
- Check MAX_UPLOAD_SIZE setting
