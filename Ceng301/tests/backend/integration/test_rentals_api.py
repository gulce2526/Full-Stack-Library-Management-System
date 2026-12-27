"""ENTEGRASYON TESTİ — /rentals. Teknikler: durum geçişi, karar tablosu, sınır değer."""
from datetime import datetime, timedelta

import pytest

from bugs import bug


def rent(client, user, book):
    return client.post("/rentals/", json={"book_id": book}, headers=user["headers"])


def give_back(client, user, rental):
    return client.post(f"/rentals/{rental}/return", headers=user["headers"])


class TestStateTransition:
    """
    DURUM GEÇİŞİ — kiralama kaydı:
        [Yok] --kirala--> [Aktif] --süre dolar--> [Gecikmiş]
                             |                        |
                             +---- iade ---> [İade Edildi] <---- iade
    """

    def _state(self, client, user):
        s = client.get("/users/me/stats", headers=user["headers"]).json()
        return s["active_rentals"], s["overdue_rentals"], s["total_rentals"]

    def test_IT11_yok_aktif_iade_edildi(self, client, db, user, make_book):
        book = make_book(stock=1)
        assert self._state(client, user) == (0, 0, 0)

        created = rent(client, user, book)
        assert created.status_code == 201
        assert created.json()["is_returned"] is False and created.json()["return_date"] is None
        assert self._state(client, user) == (1, 0, 1)
        assert db.book(book)["available_count"] == 0

        returned = give_back(client, user, created.json()["id"])
        assert returned.status_code == 200
        assert returned.json()["is_returned"] is True and returned.json()["return_date"]
        assert self._state(client, user) == (0, 0, 1)
        assert db.book(book)["available_count"] == 1

    def test_IT12_aktif_gecikmis_iade_edildi(self, client, db, user, make_book):
        rental = rent(client, user, make_book()).json()["id"]
        db.run("UPDATE rents SET due_date = NOW() - INTERVAL '1 day' WHERE id = %s", rental)
        assert self._state(client, user) == (1, 1, 1)
        assert give_back(client, user, rental).status_code == 200
        assert self._state(client, user) == (0, 0, 1)

    def test_IT13_gecersiz_gecis_iade_edilen_tekrar_iade_edilemez(self, client, db, user, make_book, make_rental):
        book = make_book(stock=1, available=1)
        r = give_back(client, user, make_rental(user, book, returned=True))
        assert (r.status_code, r.json()["detail"]) == (400, "Book already returned")
        assert db.book(book)["available_count"] == 1

    def test_IT14_iade_edilen_kitap_yeniden_kiralanabilir(self, client, user, make_book):
        """Kitap: Mevcut -> Tükendi -> Mevcut -> Tükendi döngüsü."""
        book = make_book(stock=1)
        first = rent(client, user, book).json()["id"]
        assert rent(client, user, book).status_code == 400
        give_back(client, user, first)
        assert rent(client, user, book).status_code == 201


class TestReturnDecisionTable:
    """
    KARAR TABLOSU — POST /rentals/{id}/return
      Kural                    K1   K2   K3   K4   K5   K6
      Token geçerli mi?        H    E    E    E    E    E
      Kiralama var mı?         -    H    E    E    E    E
      Kendi kiralaması mı?     -    -    H    E    E    H
      Admin mi?                -    -    H    -    -    E
      Zaten iade edilmiş mi?   -    -    -    E    H    H
      Sonuç                    401  404  403  400  200  200
    """

    @pytest.mark.parametrize("token, exists, own, is_admin, returned, expected", [
        pytest.param(False, True, True, False, False, 401, id="K1-token-yok"),
        pytest.param(True, False, True, False, False, 404, id="K2-kiralama-yok"),
        pytest.param(True, True, False, False, False, 403, id="K3-baskasinin"),
        pytest.param(True, True, True, False, True, 400, id="K4-zaten-iade"),
        pytest.param(True, True, True, False, False, 200, id="K5-kendi-kiralamasi"),
        pytest.param(True, True, False, True, False, 200, id="K6-admin-baskasi-adina"),
    ])
    def test_IT15_iade_kurallari(self, client, db, make_user, make_book, make_rental,
                                 token, exists, own, is_admin, returned, expected):
        actor = make_user("admin" if is_admin else "user")
        owner = actor if own else make_user()
        book = make_book(stock=2, available=1)
        rental = make_rental(owner, book, returned=returned) if exists else 9999
        response = client.post(f"/rentals/{rental}/return", headers=actor["headers"] if token else {})
        assert response.status_code == expected
        # Yan etki yalnızca başarılı iadede olmalı
        assert db.book(book)["available_count"] == (2 if expected == 200 else 1)


class TestCreateRental:
    def test_IT16_iade_tarihi_14_gun_sonrasi(self, client, user, make_book):
        body = rent(client, user, make_book()).json()
        delta = datetime.fromisoformat(body["due_date"]) - datetime.fromisoformat(body["rent_start"])
        assert abs(delta - timedelta(days=14)) < timedelta(seconds=5)

    def test_IT17_stok_yoksa_400(self, client, db, user, make_book):
        book = make_book(stock=1, available=0)
        r = rent(client, user, book)
        assert (r.status_code, r.json()["detail"]) == (400, "Book is out of stock")
        assert db.scalar("SELECT COUNT(*) FROM rents") == 0

    def test_IT18_giris_yapmadan_kiralanamaz(self, client, make_book):
        assert client.post("/rentals/", json={"book_id": make_book()}).status_code == 401

    @pytest.mark.parametrize("payload", [{}, {"book_id": "abc"}, {"book_id": None}], ids=["alan-yok", "metin", "null"])
    def test_IT19_gecersiz_govde_422(self, client, user, payload):
        assert client.post("/rentals/", json=payload, headers=user["headers"]).status_code == 422

    @bug("BUG-05")
    def test_IT20_silinmis_kitap_kiralanamamali(self, client, admin, user, make_book):
        book = make_book()
        assert client.delete(f"/books/{book}", headers=admin["headers"]).status_code == 204
        assert client.get(f"/books/{book}").status_code == 404
        assert rent(client, user, book).status_code in (400, 404)

    @bug("BUG-09")
    def test_IT21_var_olmayan_kitap_404_vermeli(self, client, user):
        assert rent(client, user, 9999).status_code == 404


class TestLists:
    def test_IT22_kullanici_yalnizca_kendi_kiralamalarini_gorur(self, client, make_user, make_book, make_rental):
        me, other, book = make_user(), make_user(), make_book()
        mine_active, mine_returned = make_rental(me, book), make_rental(me, book, returned=True)
        make_rental(other, book)
        ids = lambda path: {r["id"] for r in client.get(path, headers=me["headers"]).json()}  # noqa: E731
        assert ids("/rentals/my-rentals") == {mine_active, mine_returned}
        assert ids("/rentals/active") == {mine_active}

    def test_IT23_admin_tum_kiralamalari_ayrintili_gorur(self, client, admin, user, make_book, make_rental):
        make_rental(user, make_book(name="Ayrıntılı", author_id=6, categorie_id=2))
        row, = client.get("/rentals/all", headers=admin["headers"]).json()
        assert row["user"]["email"] == user["email"] and row["user"]["role"]["name"] == "user"
        assert (row["book"]["name"], row["book"]["author"]["name"], row["book"]["category"]["name"]) == \
            ("Ayrıntılı", "George Orwell", "Dystopia")

    @pytest.mark.parametrize("due, overdue", [(timedelta(minutes=-1), 1), (timedelta(minutes=1), 0)],
                             ids=["1dk-gecti", "1dk-var"])
    def test_IT24_gecikme_siniri(self, client, user, make_book, make_rental, due, overdue):
        """SINIR DEĞER: due_date < NOW()"""
        make_rental(user, make_book(), due=due)
        assert client.get("/users/me/stats", headers=user["headers"]).json()["overdue_rentals"] == overdue
