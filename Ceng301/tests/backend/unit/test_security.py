"""BİRİM TESTİ — app/core/security.py (parola özeti ve JWT)."""
from datetime import datetime, timedelta

import pytest
from jose import jwt

from app.core.config import settings
from app.core.security import (
    create_access_token, decode_access_token, get_password_hash, verify_password,
)
from bugs import bug


def _lifetime_seconds(token):
    exp = jwt.get_unverified_claims(token)["exp"]
    return exp - (datetime.utcnow() - datetime(1970, 1, 1)).total_seconds()


class TestPassword:
    def test_UT01_ozet_duz_metin_degildir_ve_dogrulanir(self):
        hashed = get_password_hash("Parola123!")
        assert hashed != "Parola123!" and hashed.startswith("$2b$")
        assert verify_password("Parola123!", hashed)

    @pytest.mark.parametrize("wrong", ["parola123!", "Parola123", "Parola123! ", ""],
                             ids=["kucuk-harf", "eksik-karakter", "sonda-bosluk", "bos"])
    def test_UT02_yanlis_parola_reddedilir(self, wrong):
        assert not verify_password(wrong, get_password_hash("Parola123!"))

    def test_UT03_ayni_parola_farkli_ozet_uretir(self):
        """Tuz (salt) kullanıldığının kanıtı."""
        assert get_password_hash("ayni") != get_password_hash("ayni")


class TestToken:
    def test_UT04_token_icindeki_eposta_geri_okunur(self):
        assert decode_access_token(create_access_token({"sub": "a@example.com"})) == "a@example.com"

    def test_UT05_varsayilan_omur_30_dakika(self):
        assert _lifetime_seconds(create_access_token({"sub": "a@example.com"})) == pytest.approx(1800, abs=3)

    @pytest.mark.parametrize("delta, valid", [
        pytest.param(timedelta(seconds=-1), False, id="sure-1sn-once-doldu"),
        pytest.param(timedelta(seconds=60), True, id="60sn-var"),
    ])
    def test_UT06_sure_siniri(self, delta, valid):
        """SINIR DEĞER: geçerlilik süresinin iki yanı."""
        token = create_access_token({"sub": "a@example.com"}, delta)
        assert (decode_access_token(token) is not None) is valid

    @bug("BUG-13")
    def test_UT07_sifir_sure_30_dakikaya_donusmemeli(self):
        """SINIR DEĞER: timedelta(0) Python'da False sayıldığı için `if expires_delta:` atlanıyor."""
        assert _lifetime_seconds(create_access_token({"sub": "a@example.com"}, timedelta(0))) <= 1

    @pytest.mark.parametrize("token", [
        pytest.param("bu-bir-token-degil", id="bicimsiz"),
        pytest.param("", id="bos"),
        pytest.param(jwt.encode({"sub": "a@example.com"}, "baska-anahtar", algorithm="HS256"), id="baska-anahtar"),
        pytest.param(jwt.encode({"rol": "admin"}, settings.SECRET_KEY, algorithm="HS256"), id="sub-alani-yok"),
        pytest.param("eyJhbGciOiJub25lIn0.eyJzdWIiOiJhQGV4YW1wbGUuY29tIn0.", id="alg-none-saldirisi"),
    ])
    def test_UT08_gecersiz_token_siniflari(self, token):
        """DENKLİK SINIFLARI: her geçersiz token sınıfı None döndürür."""
        assert decode_access_token(token) is None
