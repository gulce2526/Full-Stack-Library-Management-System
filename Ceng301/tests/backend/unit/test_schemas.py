"""BİRİM TESTİ — Pydantic şemaları. Teknik: denklik sınıfları."""
import pytest
from pydantic import ValidationError

from app.schemas import RentCreate, UserCreate


def _user(**overrides):
    return {"email": "a@example.com", "name": "Ali", "password": "x", **overrides}


@pytest.mark.parametrize("email", ["ali@example.com", "ali.veli+test@alt.example.co"], ids=["basit", "arti-ve-alt-alan"])
def test_UT14_gecerli_eposta_siniflari(email):
    assert UserCreate(**_user(email=email)).email == email


@pytest.mark.parametrize("email", ["", "ali", "ali@", "@example.com", "ali@example", "a b@example.com", "a@@example.com", None],
                         ids=["bos", "at-yok", "alan-yok", "ad-yok", "nokta-yok", "bosluklu", "cift-at", "null"])
def test_UT15_gecersiz_eposta_siniflari(email):
    with pytest.raises(ValidationError):
        UserCreate(**_user(email=email))


@pytest.mark.parametrize("field", ["email", "name", "password"])
def test_UT16_zorunlu_alan_eksikse_hata(field):
    data = _user()
    del data[field]
    with pytest.raises(ValidationError):
        UserCreate(**data)


def test_UT17_adres_ve_telefon_istege_bagli():
    created = UserCreate(**_user())
    assert created.address is None and created.phone_num is None


@pytest.mark.parametrize("value, ok", [(5, True), ("5", True), ("abc", False), (1.5, False), (None, False)])
def test_UT18_kiralama_book_id_tam_sayi_olmali(value, ok):
    if ok:
        assert RentCreate(book_id=value).book_id == 5
    else:
        with pytest.raises(ValidationError):
            RentCreate(book_id=value)
