"""ENTEGRASYON TESTİ — /auth. Teknikler: denklik sınıfları, sınır değer, karar tablosu."""
import pytest

from bugs import bug


def _payload(**overrides):
    return {"email": "yeni@example.com", "password": "Parola123!", "name": "Yeni Üye", **overrides}


class TestRegister:
    def test_IT25_gecerli_kayit_user_roluyle_olusur(self, client, db):
        r = client.post("/auth/register", json=_payload(address="Muğla", phone_num="0555"))
        assert r.status_code == 201
        assert "password" not in r.text  # ne parola ne özeti dışarı sızmalı
        row = db.one("SELECT * FROM users WHERE email = 'yeni@example.com'")
        assert row["role_id"] == 2 and row["hashed_password"] != "Parola123!"

    def test_IT26_kayitli_eposta_reddedilir(self, client, user):
        r = client.post("/auth/register", json=_payload(email=user["email"]))
        assert (r.status_code, r.json()["detail"]) == (400, "Email already registered")

    def test_IT27_istemci_kendini_admin_yapamaz(self, client, db):
        client.post("/auth/register", json=_payload(role_id=1, role="admin"))
        assert db.scalar("SELECT role_id FROM users WHERE email = 'yeni@example.com'") == 2

    @pytest.mark.parametrize("field", ["name", "password"])
    @bug("BUG-07")
    def test_IT28_bos_zorunlu_alan_reddedilmeli(self, client, field):
        """DENKLİK SINIFI: arayüzde bu alanlar 'required', API'de de reddedilmeli."""
        assert client.post("/auth/register", json=_payload(**{field: ""})).status_code == 422

    @pytest.mark.parametrize("field, length, ok", [
        ("phone_num", 19, True), ("phone_num", 20, True),
        pytest.param("phone_num", 21, False, marks=bug("BUG-06")),
        ("name", 254, True), ("name", 255, True),
        pytest.param("name", 256, False, marks=bug("BUG-06")),
    ])
    def test_IT29_metin_uzunlugu_sinirlari(self, client, field, length, ok):
        """SINIR DEĞER: phone_num VARCHAR(20), name VARCHAR(255). Aşımda 500 değil 4xx beklenir."""
        status = client.post("/auth/register", json=_payload(**{field: "1" * length})).status_code
        assert status == 201 if ok else 400 <= status < 500


class TestLoginDecisionTable:
    """
    KARAR TABLOSU — giriş
      Kural               K1   K2   K3   K4
      E-posta kayıtlı?    H    E    E    E
      Parola doğru?       -    H    E    E
      Hesap silinmiş?     -    -    E    H
      Sonuç               401  401  401  200 + token
    """

    @pytest.mark.parametrize("path, body", [("/auth/login", "json"), ("/auth/login/form", "data")],
                             ids=["json", "swagger-form"])
    @pytest.mark.parametrize("known, correct, deleted, expected", [
        pytest.param(False, False, False, 401, id="K1-eposta-yok"),
        pytest.param(True, False, False, 401, id="K2-parola-yanlis"),
        pytest.param(True, True, True, 401, id="K3-hesap-silinmis"),
        pytest.param(True, True, False, 200, id="K4-basarili"),
    ])
    def test_IT30_giris_kurallari(self, client, make_user, path, body, known, correct, deleted, expected):
        user = make_user(deleted=deleted)
        email = user["email"] if known else "yok@example.com"
        key = "email" if body == "json" else "username"
        r = client.post(path, **{body: {key: email, "password": user["password"] if correct else "yanlis"}})
        assert r.status_code == expected
        if expected == 200:
            headers = {"Authorization": f"Bearer {r.json()['access_token']}"}
            assert client.get("/users/me", headers=headers).json()["email"] == email

    def test_IT31_hata_mesaji_epostanin_varligini_ele_vermez(self, client, user):
        wrong = client.post("/auth/login", json={"email": user["email"], "password": "x"}).json()
        unknown = client.post("/auth/login", json={"email": "yok@example.com", "password": "x"}).json()
        assert wrong == unknown

    def test_IT32_sql_enjeksiyonu_ise_yaramaz(self, client, db):
        r = client.post("/auth/login/form", data={"username": "' OR '1'='1' --", "password": "x"})
        assert r.status_code == 401
        assert db.scalar("SELECT COUNT(*) FROM users") == 1
