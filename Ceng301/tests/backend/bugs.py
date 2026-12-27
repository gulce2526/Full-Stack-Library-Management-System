"""
Backend testlerinin bulduğu hatalar.

Testler, sistemin YAPTIĞI değil YAPMASI GEREKEN davranışa göre yazıldı (kaynak: proje raporu,
README ve arayüzdeki kurallar). Hata bulan test @bug("BUG-xx") ile işaretlenir:
  * hata dururken  -> test "xfailed" görünür (beklenen başarısızlık)
  * hata düzelince -> strict=True olduğu için test FAILED olur; işareti kaldırma zamanı gelmiştir
Hataları gerçek FAILED olarak görmek için:  ./run_tests.sh backend --runxfail
"""
import pytest

BUGS = {
    "BUG-01": "users.delete_date kolonu init.sql'de yok; kullanıcı silme 500 veriyor",
    "BUG-02": "Rapordaki CHECK kısıtları init.sql'de yok; negatif/tutarsız stok kaydediliyor",
    "BUG-03": "Son kopya aynı anda iki kişiye kiralanabiliyor (rent_book satırı kilitlemiyor)",
    "BUG-04": "Aynı kiralama eşzamanlı iki kez iade edilebiliyor, stok şişiyor",
    "BUG-05": "Silinmiş (soft delete) kitap hâlâ kiralanabiliyor",
    "BUG-06": "Kolon sınırını aşan metin 4xx yerine 500 veriyor",
    "BUG-07": "Arayüzdeki zorunlu alan/aralık kuralları API'de yok",
    "BUG-08": "Kapak yüklemede sunucu dosya türünü ve boyutunu denetlemiyor",
    "BUG-09": "Var olmayan kitap için 404 yerine 'out of stock' dönüyor",
    "BUG-10": "README'deki category_id filtresi sessizce yok sayılıyor (gerçek ad: categorie_id)",
    "BUG-11": "Raporda olan kitap düzenleme özelliği yok",
    "BUG-12": "Arama kutusu yazar adıyla arama vaat ediyor ama yalnızca kitap adına bakılıyor",
    "BUG-13": "create_access_token(timedelta(0)) 0 yerine 30 dakikalık token üretiyor",
    "BUG-14": ".env.example'daki DATABASE_URL biçimi uygulama tarafından okunamıyor",
    # BUG-15 .. BUG-21 arayüz ve dağıtım hatalarıdır: tests/frontend ve tests/e2e
    "BUG-22": "DEBUG varsayılan açık; 500 yanıtında Python traceback'i istemciye gidiyor",
}


def bug(bug_id: str):
    return pytest.mark.xfail(
        reason=f"{bug_id}: {BUGS[bug_id]}",
        strict=True,
        # Yalnızca doğrulama hatası "bilinen hata" sayılır; kurulum/kod hatası gizlenmez.
        raises=(AssertionError, pytest.fail.Exception),
    )
