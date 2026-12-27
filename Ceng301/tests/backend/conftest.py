"""Ortak fixture'lar. Her entegrasyon testi projenin gerçek init.sql'i ile sıfırdan kurulan bir DB'de çalışır."""
import itertools
import os
from datetime import timedelta
from pathlib import Path

import pytest

from app.core.config import settings
from app.core.security import create_access_token, get_password_hash
from app.database import get_db_connection

PASSWORD = "Parola123!"
PASSWORD_HASH = get_password_hash(PASSWORD)  # bcrypt yavaş, bir kez hesaplanır
_seq = itertools.count(1)


def pytest_collection_modifyitems(items):
    """Klasöre göre 'unit' / 'integration' işaretini otomatik ekler."""
    for item in items:
        folder = Path(str(item.fspath)).parent.name
        if folder in ("unit", "integration"):
            item.add_marker(getattr(pytest.mark, folder))


class Db:
    """Testlerin veritabanını API'den bağımsız kurup doğrulaması için ince sarmalayıcı."""

    def __init__(self, conn):
        self.conn = conn

    def run(self, sql, *params):
        with self.conn.cursor() as cur:
            cur.execute(sql, params or None)
            return cur.fetchall() if cur.description else []

    def one(self, sql, *params):
        return self.run(sql, *params)[0]

    def scalar(self, sql, *params):
        return next(iter(self.one(sql, *params).values()))

    def book(self, book_id):
        return self.one("SELECT * FROM books WHERE id = %s", book_id)


@pytest.fixture
def db():
    # init.sql tüm tabloları DROP eder: yanlışlıkla gerçek veritabanında çalışmayı engelle.
    if not settings.DATABASE_URL.endswith("_test"):
        pytest.exit("DATABASE_URL '_test' ile bitmiyor; testler durduruldu.", returncode=3)
    conn = get_db_connection()
    conn.autocommit = True
    with conn.cursor() as cur:
        cur.execute("SET client_min_messages = warning")
        cur.execute(Path(os.environ["INIT_SQL"]).read_text(encoding="utf-8"))
    yield Db(conn)
    conn.close()


@pytest.fixture
def client(db):
    from fastapi.testclient import TestClient
    from app.main import app

    # Beklenmeyen istisnaları gerçek sunucudaki gibi HTTP 500 olarak görmek için False
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c


@pytest.fixture
def make_user(db):
    def _make(role="user", deleted=False):
        n = next(_seq)
        email = f"{role}{n}@example.com"
        row = db.one(
            """INSERT INTO users (role_id, email, hashed_password, name, address, phone_num, is_deleted)
               VALUES ((SELECT id FROM roles WHERE name = %s), %s, %s, %s, 'Adres', '555-0001', %s) RETURNING *""",
            role, email, PASSWORD_HASH, f"Test {role} {n}", deleted,
        )
        token = create_access_token({"sub": email})
        return {**row, "password": PASSWORD, "headers": {"Authorization": f"Bearer {token}"}}
    return _make


@pytest.fixture
def user(make_user):
    return make_user("user")


@pytest.fixture
def admin(make_user):
    return make_user("admin")


@pytest.fixture
def make_book(db):
    def _make(stock=3, available=None, name=None, author_id=1, categorie_id=1, rented=0, deleted=False):
        return db.scalar(
            """INSERT INTO books (name, author_id, categorie_id, stock, available_count, page_num,
                                  release_date, total_rental_count, is_deleted)
               VALUES (%s, %s, %s, %s, %s, 100, 2020, %s, %s) RETURNING id""",
            name or f"Kitap {next(_seq)}", author_id, categorie_id, stock,
            stock if available is None else available, rented, deleted,
        )
    return _make


@pytest.fixture
def make_rental(db):
    def _make(user, book_id, due=timedelta(days=14), returned=False):
        return db.scalar(
            """INSERT INTO rents (user_id, book_id, due_date, is_returned, return_date)
               VALUES (%s, %s, NOW()::timestamp + %s, %s, CASE WHEN %s THEN NOW() END) RETURNING id""",
            user["id"], book_id, due, returned, returned,
        )
    return _make


@pytest.fixture
def book_form():
    """POST /books/ için geçerli form alanları; testler tek bir alanı değiştirir."""
    def _form(**overrides):
        data = {
            "name": "Yeni Kitap", "author_id": 1, "categorie_id": 1, "stock": 5, "available_count": 5,
            "page_num": 200, "release_date": 2020, "description": "Açıklama",
        }
        data.update(overrides)
        return data
    return _form


PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32


@pytest.fixture
def png():
    return {"image": ("kapak.png", PNG, "image/png")}
