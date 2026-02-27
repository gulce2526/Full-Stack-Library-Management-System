# SQLAlchemy to Raw SQL Migration Summary

## Overview
This project has been successfully migrated from SQLAlchemy ORM to raw SQL using psycopg2.

## What Was Changed

### 1. Database Layer (`app/database.py`)
- **Removed**: SQLAlchemy async engine, sessions, and Base class
- **Added**: psycopg2 connection management with RealDictCursor
- **Features**:
  - `get_db_connection()`: Creates new database connections
  - `get_db()`: FastAPI dependency for route handlers
  - `get_db_cursor()`: Context manager for standalone operations
  - `init_db()`: Executes schema.sql to initialize database

### 2. Database Schema (`schema.sql`)
- Created comprehensive SQL schema with all tables, constraints, and indexes
- Includes: roles, authors, categories, users, books, rents
- All foreign keys, primary keys, and indexes preserved
- Default role insertion included

### 3. Routers Refactored
All routers converted to use raw SQL:

#### `app/routers/auth.py`
- Registration with `INSERT ... RETURNING *`
- Login with parameterized queries
- UniqueViolation error handling for duplicate emails

#### `app/routers/users.py`
- Profile retrieval with JOINs
- Statistics using COUNT aggregations
- Dynamic UPDATE queries
- Soft delete implementation

#### `app/routers/authors.py` & `app/routers/categories.py`
- CRUD operations with raw SQL
- Foreign key violation handling
- Duplicate name prevention

#### `app/routers/books.py`
- Complex filtering with dynamic WHERE clauses
- Multi-table JOINs for nested relationships
- Image upload integration maintained
- Top 10 and newest books endpoints

#### `app/routers/rentals.py`
- Complex 5-table JOINs
- Transaction handling for book availability
- Helper function for nested object construction
- Rental creation and return logic

### 4. Dependencies (`app/core/dependencies.py`)
- `get_current_user()`: Returns Dict instead of ORM objects
- `get_current_active_user()`: Dictionary-based validation
- `require_admin()`: Role checking with raw SQL

### 5. Configuration Updates

#### `requirements.txt`
**Removed**:
- sqlalchemy==2.0.23
- asyncpg==0.29.0

**Added**:
- psycopg2-binary==2.9.9
- python-dotenv==1.0.0

#### `.env` and `app/core/config.py`
- Changed: `postgresql+asyncpg://` → `postgresql://`

### 6. Files Deleted
- `app/models.py`: ORM models no longer needed

### 7. Main Application (`app/main.py`)
- Updated lifespan to call synchronous `init_db()`
- All routers remain unchanged in registration

## Key Implementation Details

### ✅ Best Practices Followed
1. **RETURNING Clause**: All INSERT/UPDATE statements use `RETURNING *` to get created/updated data
2. **Parameterized Queries**: All queries use `%s` placeholders to prevent SQL injection
3. **RealDictCursor**: Results returned as dictionaries matching column names
4. **Error Handling**: psycopg2-specific exceptions (UniqueViolation, ForeignKeyViolation)
5. **Transaction Management**: Automatic commit/rollback in get_db() dependency
6. **No async/await**: All functions converted to synchronous (psycopg2 is sync)
7. **Nested Objects**: Proper JOIN queries with aliasing for nested relationships

### SQL Patterns Used

#### INSERT with RETURNING
```sql
INSERT INTO users (email, hashed_password, name, role_id)
VALUES (%s, %s, %s, %s)
RETURNING id, role_id, email, name, create_date, is_deleted
```

#### UPDATE with RETURNING
```sql
UPDATE users
SET address = %s, phone_num = %s
WHERE id = %s
RETURNING id, role_id, email, name, address, phone_num, create_date, is_deleted
```

#### Complex JOINs
```sql
SELECT u.id, u.email, u.name,
       r.id as role_id_nested, r.name as role_name
FROM users u
JOIN roles r ON u.role_id = r.id
WHERE u.id = %s
```

#### Dynamic Filtering
```python
where_clauses = ["b.is_deleted = FALSE"]
params = []
if category_id:
    where_clauses.append("b.categorie_id = %s")
    params.append(category_id)
where_clause = " AND ".join(where_clauses)
```

## Database Initialization

Run the following to initialize the database:

```bash
# The schema will be automatically initialized on first startup
# Or manually run:
python -c "from app.database import init_db; init_db()"
```

## Migration Checklist

- [x] Created schema.sql with all tables
- [x] Refactored database.py to use psycopg2
- [x] Updated all routers to raw SQL
- [x] Updated dependencies.py
- [x] Removed SQLAlchemy from requirements.txt
- [x] Deleted models.py
- [x] Updated DATABASE_URL format
- [x] Updated main.py for synchronous init
- [x] Verified no SQLAlchemy imports remain

## Testing Recommendations

1. **Database Connection**: Verify connection works with new psycopg2 setup
2. **Authentication**: Test register, login, and token validation
3. **CRUD Operations**: Test create, read, update, delete for all entities
4. **Nested Relationships**: Verify JOIN queries return proper nested objects
5. **Error Handling**: Test duplicate insertions, foreign key violations
6. **Transactions**: Verify commit/rollback behavior
7. **Rental Operations**: Test book availability tracking

## Notes

- All queries use parameterized statements for security
- Database connections are properly closed in finally blocks
- RealDictCursor ensures results match Pydantic schemas
- No alembic migrations needed - schema.sql is the source of truth
- The application is now fully compatible with standard PostgreSQL tools

## Rollback (if needed)

If you need to rollback to SQLAlchemy:
1. Restore `app/models.py` from git history
2. Restore old `app/database.py`
3. Revert routers to use ORM
4. Update `requirements.txt` back to SQLAlchemy
5. Change DATABASE_URL back to `postgresql+asyncpg://`
