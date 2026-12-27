# Wizard's Shelf testleri

Ödev dokümanı (testlerin amacı, adımları, sonuçları ve bulunan hatalar): **[TEST_DOKUMANI.md](TEST_DOKUMANI.md)**

Daha ayrıntılı teknik rapor (risk puanları, bütün karar tabloları, düzeltme önerileri): **[TEST_RAPORU.md](TEST_RAPORU.md)**

Her testin amacı ve nasıl çalıştığı, tek tek: **[TEST_ANLATIMI.md](TEST_ANLATIMI.md)**

## Çalıştırma

Gerekenler: Docker Desktop (açık olmalı), Node.js 20.19+, Google Chrome.

```bash
cd Ceng301/tests
./run_tests.sh            # hepsi (ilk seferde imajlar derlendiği için birkaç dakika sürer)
./run_tests.sh backend    # yalnızca birim + entegrasyon (pytest)
./run_tests.sh frontend   # yalnızca React bileşenleri (Vitest)
./run_tests.sh e2e        # yalnızca sistem + kabul (Playwright)
```

Testler kendi geçici veritabanını ve portlarını (13000, 18000) kullanır. `docker-compose.yml` ile açtığınız
geliştirme ortamına ve oradaki verilere dokunmaz, proje kodunu da değiştirmez.

## Sonuçlar nasıl okunur?

Testler sistemin **yapması gereken** davranışı bekler. Bir hatayı ortaya çıkaran test `BUG-xx` ile işaretlidir ve
"beklenen başarısızlık" sayılır:

| Araç | Geçen test | Bilinen hatayı gösteren test |
|---|---|---|
| pytest | `PASSED` | `XFAIL` + hata numarası |
| Vitest | `✓` | `expected fail` |
| Playwright | `✓` | `✘` + hata numarası (özet satırında yine "passed" sayılır) |

Hataları gerçek `FAILED` çıktısı ve nedeniyle görmek için:

```bash
SHOW_BUGS=1 ./run_tests.sh backend
```

Bir hatayı düzelttiğinizde ilgili test kırmızıya döner ("beklenen başarısızlık gerçekleşmedi"). O zaman testin
üzerindeki `@bug(...)` işaretini silin ya da `knownBug(...)` çağrısını normal teste çevirin.

## Klasörler

| Yol | İçerik |
|---|---|
| `backend/unit` | Birim testleri, veritabanı yok (UT) |
| `backend/integration` | API + gerçek PostgreSQL + `rent_book` yordamı (IT) |
| `backend/bugs.py` | Backend hatalarının listesi |
| `frontend/specs` | React bileşen ve sayfa testleri (FT) |
| `e2e/specs` | Sistem (ST) ve kabul (KT) testleri, gerçek tarayıcıda |
| `results` | Son çalıştırmanın çıktıları ve hata ekran görüntüleri |
