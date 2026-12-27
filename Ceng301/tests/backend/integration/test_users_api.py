"""ENTEGRASYON TESTİ — /users."""
import pytest

from bugs import bug


def test_IT58_profil_rol_bilgisiyle_gelir_parola_ozeti_gelmez(client, user):
    r = client.get("/users/me", headers=user["headers"])
    assert r.json()["email"] == user["email"] and r.json()["role"] == {"id": 2, "name": "user"}
    assert "password" not in r.text


@pytest.mark.parametrize("payload, address, phone", [
    pytest.param({"address": "Yeni"}, "Yeni", "555-0001", id="yalniz-adres"),
    pytest.param({"phone_num": "0999"}, "Adres", "0999", id="yalniz-telefon"),
    pytest.param({"address": "Yeni", "phone_num": "0999"}, "Yeni", "0999", id="ikisi"),
    pytest.param({}, "Adres", "555-0001", id="hicbiri"),
    pytest.param({"address": ""}, "", "555-0001", id="adresi-temizle"),
])
def test_IT59_profil_guncelleme_kombinasyonlari(client, user, payload, address, phone):
    r = client.put("/users/me", json=payload, headers=user["headers"])
    assert r.status_code == 200
    assert (r.json()["address"], r.json()["phone_num"]) == (address, phone)


def test_IT60_profil_guncellemeyle_rol_veya_eposta_degismez(client, db, user):
    client.put("/users/me", json={"role_id": 1, "email": "x@example.com", "address": "A"}, headers=user["headers"])
    row = db.one("SELECT role_id, email FROM users WHERE id = %s", user["id"])
    assert row == {"role_id": 2, "email": user["email"]}


@pytest.mark.parametrize("length, ok", [(20, True), pytest.param(21, False, marks=bug("BUG-06"))])
def test_IT61_telefon_uzunluk_siniri(client, user, length, ok):
    status = client.put("/users/me", json={"phone_num": "1" * length}, headers=user["headers"]).status_code
    assert status == 200 if ok else 400 <= status < 500


@bug("BUG-01")
def test_IT62_kullanici_kendi_hesabini_silebilmeli(client, user):
    assert client.delete("/users/me", headers=user["headers"]).status_code == 204
    assert client.get("/users/me", headers=user["headers"]).status_code == 401


@bug("BUG-01")
def test_IT63_admin_kullanici_silebilmeli(client, db, admin, user):
    assert client.delete(f"/users/{user['id']}", headers=admin["headers"]).status_code == 204
    assert db.scalar("SELECT is_deleted FROM users WHERE id = %s", user["id"]) is True


def test_IT64_olmayan_kullanici_silme_404(client, admin):
    assert client.delete("/users/9999", headers=admin["headers"]).status_code == 404


def test_IT65_silinmis_kullanicilar_listede_gorunmez(client, admin, user, make_user):
    gone = make_user(deleted=True)
    emails = {u["email"] for u in client.get("/users/", headers=admin["headers"]).json()}
    assert user["email"] in emails and gone["email"] not in emails
