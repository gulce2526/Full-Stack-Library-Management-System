# Post-Migration Setup Guide

## SQLAlchemy has been completely removed! ✅

This guide will help you set up and run the application after the migration to raw SQL.

## Prerequisites

- Python 3.8+
- PostgreSQL 12+
- Virtual environment (recommended)

## Installation Steps

### 1. Create and activate virtual environment

```bash
# Create virtual environment
python3 -m venv venv

# Activate (Linux/Mac)
source venv/bin/activate

# Activate (Windows)
venv\Scripts\activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

**Key changes in requirements.txt:**
- ❌ Removed: `sqlalchemy`, `asyncpg`, `alembic`
- ✅ Added: `psycopg2-binary`, `python-dotenv`

### 3. Configure environment variables

Update your `.env` file with the correct DATABASE_URL format:

```env
# OLD (SQLAlchemy format) - DO NOT USE
# DATABASE_URL=postgresql+asyncpg://user:password@host:port/dbname

# NEW (psycopg2 format) - USE THIS
DATABASE_URL=postgresql://user:password@host:port/dbname
```

Example:
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ceng301
```

### 4. Create PostgreSQL database

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE ceng301;

# Exit psql
\q
```

### 5. Initialize database schema

The schema will be automatically initialized when you start the application for the first time.

Alternatively, you can manually initialize it:

```bash
python3 -c "from app.database import init_db; init_db()"
```

This will execute `schema.sql` which creates all tables, constraints, and default data.

### 6. Run the application

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 7. Verify the migration

Run the verification script to ensure everything is correct:

```bash
python3 verify_migration.py
```

You should see:
```
✅ ALL CHECKS PASSED! Migration is complete.
```

## API Documentation

Once the server is running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Testing the Application

### 1. Health Check

```bash
curl http://localhost:8000/health
```

Should return: `{"status": "healthy"}`

### 2. Register a User

```bash
curl -X POST "http://localhost:8000/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpass123",
    "name": "Test User",
    "address": "123 Test St",
    "phone_num": "555-1234"
  }'
```

### 3. Login

```bash
curl -X POST "http://localhost:8000/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpass123"
  }'
```

You'll receive a JWT token to use for authenticated requests.

## Database Schema

The complete schema is in `schema.sql` with the following tables:

- **roles**: User roles (admin, user)
- **authors**: Book authors
- **categories**: Book categories
- **users**: User accounts
- **books**: Book inventory
- **rents**: Rental transactions

All tables include proper:
- Primary keys
- Foreign keys with constraints
- Indexes for performance
- Default values
- Timestamp tracking

## Key Differences from SQLAlchemy Version

### 1. Database Connection
- **Old**: Async SQLAlchemy sessions
- **New**: Synchronous psycopg2 connections with RealDictCursor

### 2. Route Handlers
- **Old**: `async def` with `db: AsyncSession = Depends(get_db)`
- **New**: `def` with `cursor = Depends(get_db)`

### 3. Query Results
- **Old**: ORM objects with attributes
- **New**: Dictionaries with column names as keys

### 4. Transactions
- **Old**: Manual `await db.commit()` and `await db.rollback()`
- **New**: Automatic via context manager (commit on success, rollback on error)

### 5. Relationships
- **Old**: Lazy loading with `relationship()`
- **New**: Explicit JOINs in SQL queries

## Troubleshooting

### Connection Error
```
Failed to connect to database
```
**Solution**: Check DATABASE_URL format and PostgreSQL service status

### Schema Not Found
```
FileNotFoundError: Schema file not found
```
**Solution**: Ensure `schema.sql` exists in the backend directory

### Import Errors
```
ModuleNotFoundError: No module named 'sqlalchemy'
```
**Solution**: Run `pip install -r requirements.txt` in your virtual environment

### Table Already Exists
```
relation "users" already exists
```
**Solution**: The tables were already created. You can either:
- Drop the database and recreate it
- Comment out the CREATE TABLE statements in schema.sql

## Docker Deployment

If using Docker, update your `Dockerfile` and `docker-compose.yml`:

```yaml
# docker-compose.yml
services:
  db:
    image: postgres:15
    environment:
      POSTGRES_DB: ceng301
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    ports:
      - "5432:5432"

  backend:
    build: ./backend
    environment:
      DATABASE_URL: postgresql://postgres:postgres@db:5432/ceng301
    ports:
      - "8000:8000"
    depends_on:
      - db
```

## Performance Notes

### Benefits of Raw SQL
✅ Better performance (no ORM overhead)
✅ More control over queries
✅ Easier to optimize complex queries
✅ Better for learning SQL
✅ Simpler debugging

### Considerations
⚠️ More verbose code
⚠️ Manual relationship handling
⚠️ Need to maintain schema.sql manually

## Next Steps

1. Test all endpoints thoroughly
2. Verify nested relationships work correctly
3. Test error handling (duplicates, FK violations)
4. Add pagination if needed
5. Consider adding connection pooling for production
6. Set up proper logging for SQL queries

## Support

For issues or questions:
1. Check `MIGRATION_SUMMARY.md` for technical details
2. Review `schema.sql` for database structure
3. Run `verify_migration.py` to check setup

## Rollback Instructions

If you need to rollback to SQLAlchemy, see the "Rollback" section in `MIGRATION_SUMMARY.md`.
