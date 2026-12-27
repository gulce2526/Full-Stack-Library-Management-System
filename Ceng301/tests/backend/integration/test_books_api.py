"""ENTEGRASYON TESTİ — /books. Teknikler: denklik sınıfları, sınır değer."""
from datetime import datetime

import pytest

from bugs import bug

THIS_YEAR = datetime.now().year


def names(response):
    assert response.status_code == 200
    return {b["name"] for b in response.json()}


class TestListAndFilter:
    @pytest.mark.parametrize("params, expected", [
        pytest.param({"search": "dune"}, {"Dune"}, id="kucuk-harf"),
        pytest.param({"search": "hob"}, {"The Hobbit"}, id="kismi-ad"),
        pytest.param({"search": "olmayan kitap"}, set(), id="sonuc-yok"),
        pytest.param({"author_id": 19}, {"It", "The Shining"}, id="yazar"),
        pytest.param({"categorie_id": 13}, {"Milk and Honey", "The Odyssey"}, id="kategori"),
        pytest.param({"author_id": 19, "search": "shin"}, {"The Shining"}, id="yazar+arama"),
        pytest.param({"author_id": 19, "categorie_id": 1}, set(), id="yazar+uyusmayan-kategori"),
        pytest.param({"search": "'; DROP TABLE books; --"}, set(), id="sql-enjeksiyonu"),
    ])
    def test_IT37_filtre_siniflari(self, client, params, expected):
        assert names(client.get("/books/", params=params)) == expected

    def test_IT38_filtre_yoksa_tum_kitaplar(self, client):
        assert len(client.get("/books/").json()) == 41

    @bug("BUG-10")
    def test_IT39_readme_deki_category_id_filtresi_calismali(self, client):
        assert names(client.get("/books/", params={"category_id": 13})) == {"Milk and Honey", "The Odyssey"}

    @bug("BUG-12")
    def test_IT40_yazar_adiyla_arama(self, client):
        """Arama kutusunda 'Search books, authors...' yazıyor; rapor da yazara göre aramadan söz ediyor."""
        assert "1984" in names(client.get("/books/", params={"search": "Orwell"}))

    @pytest.mark.parametrize("book_id, status", [("1", 200), ("41", 200), ("0", 404), ("9999", 404), ("abc", 422)])
    def test_IT41_kitap_detayi(self, client, book_id, status):
        """SINIR DEĞER: ilk ve son geçerli id (1, 41), sınır dışı (0, 9999) ve yanlış tür."""
        assert client.get(f"/books/{book_id}").status_code == status

    @pytest.mark.parametrize("total", [9, 10, 11])
    @pytest.mark.parametrize("path", ["/books/top-10", "/books/newest"])
    def test_IT42_ilk_10_siniri(self, client, db, make_book, path, total):
        """SINIR DEĞER: LIMIT 10"""
        db.run("DELETE FROM books")
        for _ in range(total):
            make_book()
        assert len(client.get(path).json()) == min(total, 10)

    def test_IT43_top10_en_cok_kiralanana_gore_sirali(self, client, make_book):
        make_book(name="İkinci", rented=50)
        make_book(name="Birinci", rented=99)
        make_book(name="Silinmiş", rented=500, deleted=True)
        assert [b["name"] for b in client.get("/books/top-10").json()][:2] == ["Birinci", "İkinci"]


class TestCreate:
    def _post(self, client, admin, data, files):
        return client.post("/books/", data=data, files=files, headers=admin["headers"])

    def test_IT44_gecerli_kitap_eklenir_ve_listelenir(self, client, admin, book_form, png):
        r = self._post(client, admin, book_form(), png)
        assert r.status_code == 201
        assert r.json()["image_url"].startswith("/static/images/") and r.json()["image_url"].endswith(".png")
        assert "Yeni Kitap" in names(client.get("/books/", params={"search": "Yeni Kitap"}))

    @pytest.mark.parametrize("field", ["author_id", "categorie_id"])
    def test_IT45_olmayan_yazar_veya_kategori_404(self, client, admin, book_form, png, field):
        assert self._post(client, admin, book_form(**{field: 9999}), png).status_code == 404

    @pytest.mark.parametrize("field, value", [("stock", "abc"), ("stock", "1.5"), ("page_num", ""), ("name", "")])
    def test_IT46_yanlis_turde_veya_bos_deger_422(self, client, admin, book_form, png, field, value):
        assert self._post(client, admin, book_form(**{field: value}), png).status_code == 422

    def test_IT47_kapak_resmi_zorunlu(self, client, admin, book_form):
        assert self._post(client, admin, book_form(), None).status_code == 422

    @pytest.mark.parametrize("overrides, ok", [
        pytest.param({"stock": 0, "available_count": 0}, True, id="stok-0"),
        pytest.param({"stock": -1, "available_count": -1}, False, id="stok-eksi1", marks=bug("BUG-02")),
        pytest.param({"stock": 5, "available_count": 6}, False, id="mevcut-stoktan-fazla", marks=bug("BUG-02")),
        pytest.param({"page_num": 1}, True, id="sayfa-1"),
        pytest.param({"page_num": 0}, False, id="sayfa-0", marks=bug("BUG-07")),
        pytest.param({"release_date": THIS_YEAR + 10}, True, id="yil-arti10"),
        pytest.param({"release_date": THIS_YEAR + 11}, False, id="yil-arti11", marks=bug("BUG-07")),
        pytest.param({"release_date": -1}, False, id="yil-eksi1", marks=bug("BUG-07")),
        pytest.param({"name": "   "}, False, id="ad-sadece-bosluk", marks=bug("BUG-07")),
        pytest.param({"name": "a" * 255}, True, id="ad-255"),
        pytest.param({"name": "a" * 256}, False, id="ad-256", marks=bug("BUG-06")),
    ])
    def test_IT48_sayisal_ve_metinsel_sinirlar(self, client, admin, book_form, png, overrides, ok):
        """SINIR DEĞER: arayüzdeki (AdminPanel.jsx) ve rapordaki kurallar API'de de geçerli olmalı."""
        status = self._post(client, admin, book_form(**overrides), png).status_code
        assert status == 201 if ok else 400 <= status < 500

    MB5 = 5 * 1024 * 1024

    @pytest.mark.parametrize("filename, mime, size, ok", [
        pytest.param("k.png", "image/png", MB5, True, id="png-tam-5MB"),
        pytest.param("k.png", "image/png", MB5 + 1, False, id="png-5MB-arti-1-bayt", marks=bug("BUG-08")),
        pytest.param("k.html", "text/html", 100, False, id="html-dosyasi", marks=bug("BUG-08")),
    ])
    def test_IT49_kapak_dosyasi(self, client, admin, book_form, filename, mime, size, ok):
        """SINIR DEĞER + DENKLİK: config.MAX_UPLOAD_SIZE = 5 MB tanımlı ama hiç kullanılmıyor."""
        files = {"image": (filename, b"x" * size, mime)}
        assert (self._post(client, admin, book_form(), files).status_code == 201) is ok


class TestUpdateAndDelete:
    @bug("BUG-11")
    def test_IT50_admin_kitabi_duzenleyebilmeli(self, client, admin):
        """Rapor: 'Add, edit, and delete books from the catalog'."""
        r = client.put("/books/1", json={"name": "Dune (Yeni Baskı)"}, headers=admin["headers"])
        assert r.status_code == 200

    def test_IT51_silme_yumusaktir_ve_kitap_listeden_duser(self, client, db, admin):
        assert client.delete("/books/1", headers=admin["headers"]).status_code == 204
        assert client.get("/books/1").status_code == 404
        assert "Dune" not in names(client.get("/books/"))
        row = db.book(1)
        assert row["is_deleted"] is True and row["delete_date"] is not None

    def test_IT52_olmayan_kitap_silinemez(self, client, admin):
        assert client.delete("/books/9999", headers=admin["headers"]).status_code == 404

    def test_IT53_kiradaki_kitap_silinse_de_iade_edilebilir(self, client, admin, user, make_book, make_rental):
        book = make_book(stock=3, available=2)
        rental = make_rental(user, book)
        client.delete(f"/books/{book}", headers=admin["headers"])
        assert client.post(f"/rentals/{rental}/return", headers=user["headers"]).status_code == 200
