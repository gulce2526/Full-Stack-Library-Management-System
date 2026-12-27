"""
ENTEGRASYON TESTİ — rent_book saklı yordamı ve eşzamanlılık.
En yüksek riskli bileşen: stok ve kiralama kaydı aynı anda değişiyor.
"""
import threading
import time

import psycopg2
import pytest

from app.database import get_db_connection
from app.routers.rentals import return_rental
from bugs import bug

CALL = "CALL rent_book(%s, %s, (NOW() + INTERVAL '14 days')::timestamp)"


@pytest.mark.parametrize("available, ok", [
    pytest.param(0, False, id="0-sinirin-alti"),
    pytest.param(1, True, id="1-sinir"),
    pytest.param(2, True, id="2-sinirin-ustu"),
])
def test_IT07_mevcut_adet_siniri(db, user, make_book, available, ok):
    """SINIR DEĞER: `IF v_available > 0` koşulunun iki yanı."""
    book = make_book(stock=2, available=available)
    if ok:
        db.run(CALL, user["id"], book)
        row = db.book(book)
        assert (row["available_count"], row["total_rental_count"]) == (available - 1, 1)
        assert db.scalar("SELECT COUNT(*) FROM rents WHERE book_id = %s", book) == 1
    else:
        with pytest.raises(psycopg2.errors.RaiseException, match="out of stock"):
            db.run(CALL, user["id"], book)
        assert db.scalar("SELECT COUNT(*) FROM rents WHERE book_id = %s", book) == 0


def test_IT08_hata_olursa_hicbir_sey_degismez(db, make_book):
    """Atomiklik: olmayan kullanıcı -> INSERT patlar, stok düşmemeli."""
    book = make_book(stock=2)
    with pytest.raises(psycopg2.errors.ForeignKeyViolation):
        db.run(CALL, 9999, book)
    row = db.book(book)
    assert (row["available_count"], row["total_rental_count"]) == (2, 0)


def _run_overlapping(first, second):
    """
    İki işlemi kesin olarak çakıştırır (zamanlamaya/şansa bağlı değildir):
    1. işlem çalışır ama commit etmez -> 2. işlem başlar, eski veriyi okur ve kilitte bekler
    -> 1. işlem commit eder -> 2. işlem devam eder.
    """
    a, b = get_db_connection(), get_db_connection()
    errors = []

    def run_second():
        try:
            second(b.cursor())
            b.commit()
        except Exception as exc:  # noqa: BLE001 - hangi hatayla reddedildiği önemli değil
            errors.append(exc)
            b.rollback()

    try:
        first(a.cursor())
        thread = threading.Thread(target=run_second)
        thread.start()
        with a.cursor() as cur:  # 2. işlem gerçekten kilitte bekleyene kadar bekle
            for _ in range(100):
                cur.execute("SELECT 1 FROM pg_stat_activity WHERE pid = %s AND wait_event_type = 'Lock'",
                            (b.info.backend_pid,))
                if cur.fetchone():
                    break
                time.sleep(0.02)
            else:
                raise RuntimeError("İkinci işlem kilitte beklemedi; test senaryosu kurulamadı")
        a.commit()
        thread.join(timeout=10)
    finally:
        a.close()
        b.close()
    return errors


@bug("BUG-03")
def test_IT09_son_kopya_ayni_anda_iki_kisiye_verilmemeli(db, make_user, make_book):
    u1, u2, book = make_user(), make_user(), make_book(stock=1)
    _run_overlapping(lambda c: c.execute(CALL, (u1["id"], book)),
                     lambda c: c.execute(CALL, (u2["id"], book)))
    active = db.scalar("SELECT COUNT(*) FROM rents WHERE book_id = %s AND NOT is_returned", book)
    assert (active, db.book(book)["available_count"]) == (1, 0)


@bug("BUG-04")
def test_IT10_es_zamanli_cift_iade_stogu_bir_kez_artirmali(db, user, make_book, make_rental):
    book = make_book(stock=1, available=0)
    rental = make_rental(user, book)
    _run_overlapping(lambda c: return_rental(rental, user, c), lambda c: return_rental(rental, user, c))
    assert db.book(book)["available_count"] == 1
