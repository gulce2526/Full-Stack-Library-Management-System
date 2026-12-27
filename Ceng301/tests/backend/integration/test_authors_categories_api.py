"""ENTEGRASYON TESTİ — /authors ve /categories (aynı kurallar, aynı testler)."""
import pytest

from bugs import bug

pytestmark = pytest.mark.parametrize("resource", ["authors", "categories"])


def test_IT54_ekle_ve_listele(client, admin, resource):
    created = client.post(f"/{resource}", json={"name": "Yeni Ad"}, headers=admin["headers"])
    assert created.status_code == 201
    assert created.json() in client.get(f"/{resource}").json()


def test_IT55_ayni_ad_ikinci_kez_eklenemez(client, admin, resource):
    client.post(f"/{resource}", json={"name": "Tek"}, headers=admin["headers"])
    assert client.post(f"/{resource}", json={"name": "Tek"}, headers=admin["headers"]).status_code == 400


@pytest.mark.parametrize("name", ["", "   "], ids=["bos", "sadece-bosluk"])
@bug("BUG-07")
def test_IT56_bos_ad_reddedilmeli(client, admin, resource, name):
    """Arayüz `!name.trim()` kontrolü yapıyor, API yapmıyor."""
    assert client.post(f"/{resource}", json={"name": name}, headers=admin["headers"]).status_code == 422


@pytest.mark.parametrize("exists, has_books, expected", [
    pytest.param(False, False, 404, id="K1-kayit-yok"),
    pytest.param(True, True, 400, id="K2-kitabi-var"),
    pytest.param(True, False, 204, id="K3-kitabi-yok"),
])
def test_IT57_silme_karar_tablosu(client, db, admin, resource, exists, has_books, expected):
    """KARAR TABLOSU: kayıt var mı? x bağlı kitabı var mı?"""
    if not exists:
        target = 9999
    elif has_books:
        target = 1
    else:
        target = db.scalar(f"INSERT INTO {resource} (name) VALUES ('Boş') RETURNING id")
    before = db.scalar(f"SELECT COUNT(*) FROM {resource}")
    assert client.delete(f"/{resource}/{target}", headers=admin["headers"]).status_code == expected
    assert db.scalar(f"SELECT COUNT(*) FROM {resource}") == before - (expected == 204)
