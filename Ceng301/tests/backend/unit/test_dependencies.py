"""BİRİM TESTİ — app/core/dependencies.py. Veritabanı imleci mock'lanır."""
from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException

from app.core.dependencies import get_current_active_user, get_current_user, require_admin
from app.core.security import create_access_token

ROW = {"id": 7, "role_id": 2, "email": "a@example.com", "is_deleted": False}


def _cursor(row):
    cursor = MagicMock()
    cursor.fetchone.return_value = row
    return cursor


def test_UT09_gecerli_token_kullaniciyi_dondurur():
    cursor = _cursor(ROW)
    assert get_current_user(create_access_token({"sub": "a@example.com"}), cursor) == ROW
    sql, params = cursor.execute.call_args[0]
    assert params == ("a@example.com",) and "is_deleted = FALSE" in sql


def test_UT10_gecersiz_token_veritabanina_gitmeden_401():
    cursor = _cursor(ROW)
    with pytest.raises(HTTPException) as e:
        get_current_user("bozuk", cursor)
    assert e.value.status_code == 401
    cursor.execute.assert_not_called()


def test_UT11_token_gecerli_ama_kullanici_yoksa_401():
    with pytest.raises(HTTPException) as e:
        get_current_user(create_access_token({"sub": "yok@example.com"}), _cursor(None))
    assert e.value.status_code == 401


def test_UT12_silinmis_kullanici_aktif_sayilmaz():
    with pytest.raises(HTTPException) as e:
        get_current_active_user({**ROW, "is_deleted": True})
    assert e.value.status_code == 400


@pytest.mark.parametrize("role_id, allowed", [(1, True), (2, False), (0, False), (None, False)])
def test_UT13_yalnizca_admin_rolu_gecer(role_id, allowed):
    current = {**ROW, "role_id": role_id}
    if allowed:
        assert require_admin(current) == current
    else:
        with pytest.raises(HTTPException) as e:
            require_admin(current)
        assert e.value.status_code == 403
