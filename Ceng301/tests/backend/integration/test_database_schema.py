"""
ENTEGRASYON TESTİ — init.sql ile proje raporu (Bölüm 3, 4 ve 8.3) uyumlu mu?
Beklenen değerler rapordan, gerçek değerler çalışan PostgreSQL'den alınır.
"""
import psycopg2
import pytest

from bugs import bug


@pytest.mark.parametrize("table, count", [("roles", 2), ("users", 1), ("categories", 13), ("authors", 40), ("books", 41)])
def test_IT01_baslangic_verisi_raporla_ayni(db, table, count):
    assert db.scalar(f"SELECT COUNT(*) FROM {table}") == count


def _columns(db, table):
    rows = db.run("SELECT column_name FROM information_schema.columns WHERE table_name = %s", table)
    return {r["column_name"] for r in rows}


@pytest.mark.parametrize("table, expected", [
    pytest.param("users", {"id", "role_id", "email", "hashed_password", "name", "address", "phone_num",
                           "create_date", "is_deleted", "delete_date"}, id="users", marks=bug("BUG-01")),
    pytest.param("books", {"id", "author_id", "categorie_id", "name", "stock", "available_count", "page_num",
                           "release_date", "description", "image_url", "total_rental_count", "create_date",
                           "is_deleted", "delete_date"}, id="books"),
    pytest.param("rents", {"id", "user_id", "book_id", "rent_start", "due_date", "return_date", "is_returned"},
                 id="rents"),
])
def test_IT02_tablo_kolonlari_raporla_ayni(db, table, expected):
    assert _columns(db, table) == expected


@pytest.mark.parametrize("stock, available", [
    pytest.param(-1, -1, id="stok-negatif", marks=bug("BUG-02")),
    pytest.param(1, -1, id="mevcut-negatif", marks=bug("BUG-02")),
    pytest.param(1, 2, id="mevcut-stoktan-fazla", marks=bug("BUG-02")),
])
def test_IT03_check_kisitlari_gecersiz_stogu_engeller(make_book, stock, available):
    """SINIR DEĞER: raporda CHECK (stock >= 0), (available_count >= 0), (available_count <= stock) var."""
    with pytest.raises(psycopg2.errors.CheckViolation):
        make_book(stock=stock, available=available)


@pytest.mark.parametrize("stock, available", [(0, 0), (1, 0), (1, 1)])
def test_IT04_check_sinirindaki_gecerli_degerler_kabul_edilir(make_book, stock, available):
    assert make_book(stock=stock, available=available)


def test_IT05_yabanci_anahtar_olmayan_yazari_engeller(make_book):
    with pytest.raises(psycopg2.errors.ForeignKeyViolation):
        make_book(author_id=9999)


def test_IT06_eposta_benzersizdir(db, user):
    with pytest.raises(psycopg2.errors.UniqueViolation):
        db.run("INSERT INTO users (role_id, email, hashed_password, name) VALUES (2, %s, 'x', 'x')", user["email"])
