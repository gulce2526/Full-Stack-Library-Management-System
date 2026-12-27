"""
ENTEGRASYON TESTİ — rol bazlı erişim.
KARAR TABLOSU: her yönetici işlemi x {girişsiz, user, admin} -> 401 / 403 / başarılı
"""
import pytest

from app.database import get_db
from app.main import app
from bugs import bug

ADMIN_ENDPOINTS = [
    ("GET", "/users/", 200), ("GET", "/rentals/all", 200),
    ("POST", "/authors", 201), ("POST", "/categories", 201), ("POST", "/books/", 201),
    ("DELETE", "/authors/{author}", 204), ("DELETE", "/categories/{category}", 204), ("DELETE", "/books/1", 204),
]
MEMBER_ENDPOINTS = ["/users/me", "/users/me/stats", "/rentals/my-rentals", "/rentals/active"]
PUBLIC_ENDPOINTS = ["/", "/health", "/books/", "/books/1", "/books/top-10", "/books/newest", "/authors", "/categories"]


@pytest.mark.parametrize("role", ["girissiz", "user", "admin"])
@pytest.mark.parametrize("method, path, success", ADMIN_ENDPOINTS, ids=[f"{m} {p}" for m, p, _ in ADMIN_ENDPOINTS])
def test_IT33_yonetici_islemleri(client, db, make_user, book_form, png, method, path, success, role):
    path = path.format(author=db.scalar("INSERT INTO authors (name) VALUES ('Kitapsız') RETURNING id"),
                       category=db.scalar("INSERT INTO categories (name) VALUES ('Kitapsız') RETURNING id"))
    body = {}
    if method == "POST":
        body = {"data": book_form(), "files": png} if path == "/books/" else {"json": {"name": "Yeni"}}
    headers = {} if role == "girissiz" else make_user(role)["headers"]
    expected = {"girissiz": 401, "user": 403, "admin": success}[role]
    assert client.request(method, path, headers=headers, **body).status_code == expected


@pytest.mark.parametrize("path", MEMBER_ENDPOINTS)
def test_IT34_uye_sayfalari_giris_ister(client, user, path):
    assert client.get(path).status_code == 401
    assert client.get(path, headers=user["headers"]).status_code == 200


@pytest.mark.parametrize("path", PUBLIC_ENDPOINTS)
def test_IT35_herkese_acik_sayfalar(client, path):
    assert client.get(path).status_code == 200


def test_IT36_silinen_kullanicinin_eski_tokeni_gecersiz(client, make_user):
    assert client.get("/users/me", headers=make_user(deleted=True)["headers"]).status_code == 401


@bug("BUG-22")
def test_IT66_beklenmeyen_hata_ic_ayrinti_sizdirmamali(client, monkeypatch):
    def broken_db():
        raise RuntimeError("gizli-ayrinti")

    monkeypatch.setitem(app.dependency_overrides, get_db, broken_db)
    r = client.get("/authors")
    assert r.status_code == 500
    assert "Traceback" not in r.text and "gizli-ayrinti" not in r.text
