"""BİRİM TESTİ — app/database.py. psycopg2.connect mock'lanır, gerçek bağlantı açılmaz."""
from unittest.mock import MagicMock

import pytest

from app import database
from bugs import bug


@pytest.fixture
def connect(monkeypatch):
    mock = MagicMock()
    monkeypatch.setattr(database.psycopg2, "connect", mock)
    return mock


def _parse(monkeypatch, connect, url):
    monkeypatch.setattr(database.settings, "DATABASE_URL", url)
    database.get_db_connection()
    kwargs = connect.call_args.kwargs
    return tuple(kwargs[k] for k in ("user", "password", "host", "port", "database"))


@pytest.mark.parametrize("url, expected", [
    pytest.param("postgresql://u:p@db:5433/x", ("u", "p", "db", "5433", "x"), id="tam-adres"),
    pytest.param("postgresql://u:p@db/x", ("u", "p", "db", "5432", "x"), id="port-yok-varsayilan-5432"),
    pytest.param("postgresql://u@db/x", ("u", "", "db", "5432", "x"), id="parola-yok"),
])
def test_UT19_baglanti_adresi_ayristirilir(monkeypatch, connect, url, expected):
    assert _parse(monkeypatch, connect, url) == expected


@bug("BUG-14")
def test_UT20_env_example_adresi_calismali(monkeypatch, connect):
    """.env.example dosyasındaki adres birebir kullanıldı."""
    url = "postgresql+asyncpg://postgres:postgres@localhost/ceng301"
    assert _parse(monkeypatch, connect, url) == ("postgres", "postgres", "localhost", "5432", "ceng301")


def test_UT21_bicimsiz_adres_anlasilir_hata_verir(monkeypatch, connect):
    monkeypatch.setattr(database.settings, "DATABASE_URL", "gecersiz")
    with pytest.raises(Exception, match="Failed to connect to database"):
        database.get_db_connection()
    connect.assert_not_called()


def test_UT22_basarili_islem_commit_edilir(connect):
    conn = connect.return_value
    with database.get_db_cursor():
        pass
    conn.commit.assert_called_once()
    conn.rollback.assert_not_called()
    conn.close.assert_called_once()


def test_UT23_hata_olursa_rollback_yapilir_ve_baglanti_kapanir(connect):
    conn = connect.return_value
    with pytest.raises(ValueError):
        with database.get_db_cursor():
            raise ValueError("bir şey ters gitti")
    conn.rollback.assert_called_once()
    conn.commit.assert_not_called()
    conn.close.assert_called_once()
