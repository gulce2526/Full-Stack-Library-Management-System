import psycopg2
import psycopg2.extras
from contextlib import contextmanager
from typing import Generator
from app.core.config import settings


def get_db_connection():
    """
    Create and return a new database connection.
    Uses RealDictCursor to return results as dictionaries.
    """
    # Parse connection parameters from URL
    # Format: postgresql://user:password@host:port/database
    db_url = settings.DATABASE_URL.replace("postgresql://", "")

    try:
        if "@" in db_url:
            auth, rest = db_url.split("@", 1)
            user, password = auth.split(":", 1) if ":" in auth else (auth, "")
            host_port, database = rest.split("/", 1)
            host, port = host_port.split(":", 1) if ":" in host_port else (host_port, "5432")
        else:
            raise ValueError("Invalid database URL format")

        conn = psycopg2.connect(
            host=host,
            port=port,
            database=database,
            user=user,
            password=password,
            cursor_factory=psycopg2.extras.RealDictCursor
        )
        return conn
    except Exception as e:
        raise Exception(f"Failed to connect to database: {str(e)}")


@contextmanager
def get_db_cursor() -> Generator:
    """
    Context manager for database operations.
    Automatically handles connection, cursor, commit/rollback, and cleanup.

    Usage:
        with get_db_cursor() as cursor:
            cursor.execute("SELECT * FROM users")
            results = cursor.fetchall()
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        yield cursor
        conn.commit()
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        cursor.close()
        conn.close()


def get_db():
    """
    FastAPI dependency function for database access.
    Yields a cursor that returns results as dictionaries.

    Usage in FastAPI routes:
        @app.get("/users")
        def get_users(cursor = Depends(get_db)):
            cursor.execute("SELECT * FROM users")
            return cursor.fetchall()
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        yield cursor
        conn.commit()
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        cursor.close()
        conn.close()


def init_db():
    """
    Initialize database by running schema.sql file.
    This replaces SQLAlchemy's create_all functionality.
    """
    import os

    schema_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "schema.sql")

    if not os.path.exists(schema_path):
        raise FileNotFoundError(f"Schema file not found at {schema_path}")

    with open(schema_path, 'r') as f:
        schema_sql = f.read()

    with get_db_cursor() as cursor:
        cursor.execute(schema_sql)
