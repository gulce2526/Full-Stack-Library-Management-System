# Testlerin Ayrıntılı Anlatımı

Bu dosya, `tests/` klasöründe ne yapıldığını, her testin **neden** yazıldığını ve **nasıl** çalıştığını anlatır.
Ödev raporu ayrı bir dosyadır: [TEST_RAPORU.md](TEST_RAPORU.md). Orada sonuçlar ve hatalar, burada işin mantığı var.

Test numaralarına tıklayınca ilgili kod satırı açılır.

**İçindekiler**

1. [Neler yapıldı, hangi sırayla?](#1-neler-yapıldı-hangi-sırayla)
2. [Kodu okumak için gereken 7 kavram](#2-kodu-okumak-için-gereken-7-kavram)
3. [Test ortamı nasıl çalışıyor?](#3-test-ortamı-nasıl-çalışıyor)
4. [Birim testleri (UT)](#4-birim-testleri-ut)
5. [Entegrasyon testleri (IT)](#5-entegrasyon-testleri-it)
6. [Arayüz testleri (FT)](#6-arayüz-testleri-ft)
7. [Sistem testleri (ST)](#7-sistem-testleri-st)
8. [Kabul testleri (KT)](#8-kabul-testleri-kt)
9. [Statik test](#9-statik-test)
10. [Kendin dene](#10-kendin-dene)

---

## 1. Neler yapıldı, hangi sırayla?

1. **Proje okundu.** Backend, frontend, `init.sql`, README ve CENG 301 raporu incelendi.
2. **"Doğru davranış" belirlendi.** Bir testin beklenen sonucu koddan alınırsa test hiçbir zaman hata bulamaz, çünkü kod
   kendisiyle hep aynı fikirdedir. Bu yüzden beklenen sonuçlar rapordan, README'den ve arayüzdeki kurallardan alındı.
   Örnek: rapor `available_count <= stock` diyor, öyleyse test bunu bekler.
3. **Riskler sıralandı.** Önce stok ve kiralama, sonra yetkilendirme, en son arama.
4. **Ayrı bir test ortamı kuruldu.** Kendi veritabanı ve portları var; geliştirme verilerine dokunmaz.
5. **Testler aşağıdan yukarı yazıldı.** Önce tek fonksiyonlar, sonra API ve veritabanı, sonra arayüz, en son tüm sistem.
6. **Testlerin kendisi sınandı** (aşağıda).
7. **Statik analiz araçları çalıştırıldı** ve rapor yazıldı.

### Testler nasıl sınandı?

Hatalı bir test, testsizlikten daha kötüdür: boş yere güven verir. İki kontrol yapıldı.

- **Neden doğru mu?** Hata gösteren her testin gerçek hata mesajına bakıldı.
- **Hata düzelince test bunu fark ediyor mu?** Backend'in geçici bir kopyasında hataların bir kısmı düzeltildi. O hataları
  gösteren 16 testin hepsi durum değiştirdi. Kopya sonra silindi, asıl projede hiçbir şey değişmedi.

Bu sırada testlerdeki iki yanlış da bulunup düzeltildi. KT02, arama sonucu gelmeden ekrandaki eski kitapları sayıyordu.
IT53 ise baştan tutarsız bir stokla başlıyordu.

---

## 2. Kodu okumak için gereken 7 kavram

**Hazırla, çalıştır, doğrula.** Her testin iskeleti budur:

```python
def test_IT17_stok_yoksa_400(self, client, db, user, make_book):
    book = make_book(stock=1, available=0)                       # hazırla: tükenmiş kitap
    r = rent(client, user, book)                                 # çalıştır: kiralamayı dene
    assert (r.status_code, r.json()["detail"]) == (400, "Book is out of stock")   # doğrula
    assert db.scalar("SELECT COUNT(*) FROM rents") == 0          # yan etki de olmamalı
```

**`assert` / `expect`.** "Bu doğru olmalı" demektir. Doğru değilse test o satırda başarısız olur.

**Fixture.** Testin ihtiyaç duyduğu hazır malzeme. Üstteki `client`, `db`, `user` ve `make_book` birer fixture'dır. pytest,
parametre adına bakıp ilgili fonksiyonu [conftest.py](backend/conftest.py) içinden kendisi çalıştırır.

**Parametrize.** Aynı testi farklı değerlerle tekrar çalıştırır. Denklik sınıfları ve sınır değerler böyle yazıldı. 142 test
durumunun 302 çalıştırma etmesinin nedeni budur.

**Mock.** Gerçek parçanın yerine konan taklit. Birim testinde veritabanı, arayüz testinde API taklittir. Böylece test hızlı olur ve
hata çıkarsa suçlunun yalnızca sınanan parça olduğu bilinir.

**HTTP durum kodları.**

| Kod | Anlamı | Kod | Anlamı |
|---|---|---|---|
| 200 / 201 / 204 | Başarılı / oluşturuldu / silindi | 404 | Kayıt yok |
| 400 | İş kuralına aykırı | 405 | Bu işlem tanımlı değil |
| 401 | Giriş yapılmamış | 422 | Gönderilen veri geçersiz |
| 403 | Giriş var, yetki yok | 500 | Sunucu çöktü (her zaman hatadır) |

**Bilinen hata işareti.** Hata bulan testler silinmedi, işaretlendi:

```python
@bug("BUG-05")
def test_IT20_silinmis_kitap_kiralanamamali(...):
```

Bu işaret "testin şu an başarısız olmasını bekliyorum" der. Hata durdukça test paketi yeşil kalır ama hata listede görünür. Hata
düzeltilince test beklenmedik biçimde geçer ve paket kırmızıya döner; böylece işareti kaldırmayı unutmazsın. Arayüzde aynı işi
`knownBug("BUG-15", ...)` yapar.

---

## 3. Test ortamı nasıl çalışıyor?

```mermaid
flowchart LR
    R[run_tests.sh] --> P[pytest<br/>UT + IT]
    R --> V[Vitest<br/>FT]
    R --> W[Playwright<br/>ST + KT]
    P --> D1[(test-db<br/>PostgreSQL)]
    V --> M[Taklit API]
    W --> N[Chrome] --> F[nginx + React<br/>:13000]
    N --> B[FastAPI<br/>:18000] --> D2[(e2e-db<br/>PostgreSQL)]
```

| Dosya | Görevi |
|---|---|
| [run_tests.sh](run_tests.sh) | Üç paketi aynı anda çalıştırır, çıktıları `results/` klasörüne yazar, sonunda konteynerleri kapatır |
| [docker-compose.test.yml](docker-compose.test.yml) | Test veritabanlarını ve test sunucularını tanımlar. Veritabanları bellekte durur, kapanınca silinir |
| [backend/Dockerfile](backend/Dockerfile) | Projeyle aynı Python 3.11 ve aynı kütüphaneler, ek olarak pytest |
| [backend/conftest.py](backend/conftest.py) | Backend fixture'ları |
| [backend/bugs.py](backend/bugs.py) | Backend hatalarının listesi ve `@bug` işareti |
| [frontend/vitest.config.js](frontend/vitest.config.js) | Projenin `src` klasörünü test araçlarına bağlar, projeye bir şey kurmaz |
| [frontend/helpers.jsx](frontend/helpers.jsx) | Örnek üye ve kitap, taklit API, `knownBug`, çökme yakalayıcı |
| [e2e/global-setup.js](e2e/global-setup.js) | Testlerden önce README'deki adımlarla bir yönetici oluşturur |
| [e2e/support.js](e2e/support.js) | Giriş yapma, üye ve kitap oluşturma gibi ortak adımlar |

Backend'de en çok kullanılan fixture'lar:

- **`db`**: Her entegrasyon testinden önce projenin gerçek `init.sql` dosyasını çalıştırıp veritabanını sıfırlar. Bu sayede
  testler birbirini etkilemez. `init.sql` tabloları sildiği için bir güvenlik kilidi de var: veritabanının adı `_test` ile
  bitmiyorsa testler hiç başlamaz.
- **`client`**: FastAPI uygulamasına istek atan taklit tarayıcı.
- **`user`, `admin`, `make_user`**: Hazır üye veya yönetici ve giriş token'ı.
- **`make_book`, `make_rental`**: İstenen stokla kitap, istenen tarihle kiralama oluşturur. Kayıtlar API'ye uğramadan doğrudan
  veritabanına yazılır, böylece hazırlık adımı sınanan koda bağlı olmaz.

---

## 4. Birim testleri (UT)

**Amaç:** Tek bir fonksiyonu, geri kalan her şeyden ayrı sınamak. Veritabanı yok, ağ yok.

### 4.1 Parola ve token: [test_security.py](backend/unit/test_security.py)

Sınanan kod: `backend/app/core/security.py`

- **[UT01](backend/unit/test_security.py#L20) Parola düz metin saklanmıyor.** Parola özetlenir. Özetin paroladan farklı olduğu, bcrypt biçiminde (`$2b$`)
  başladığı ve doğru parolayla doğrulandığı kontrol edilir.
- **[UT02](backend/unit/test_security.py#L27) Yanlış parola reddediliyor.** Dört yanlış türü denenir: küçük harf, eksik karakter, sonda boşluk ve boş metin.
- **[UT03](backend/unit/test_security.py#L30) Aynı parola her seferinde farklı özet üretiyor.** Özete rastgele bir ek (tuz) karıştığını kanıtlar. Tuz olmasa aynı
  parolayı kullanan iki üye veritabanından anlaşılırdı.
- **[UT04](backend/unit/test_security.py#L36) Token çözülünce aynı kişi çıkıyor.** E-postayla token üretilir, çözülür, aynı e-posta beklenir.
- **[UT05](backend/unit/test_security.py#L39) Token ömrü 30 dakika.** Token'ın içindeki bitiş zamanından şimdiki zaman çıkarılır, 1800 saniye beklenir. Hesaplama
  süresi için 3 saniye pay bırakılır.
- **[UT06](backend/unit/test_security.py#L46) Süresi dolan token geçersiz.** Sınır değer: süresi 1 saniye önce dolmuş token reddedilir, 60 saniyesi olan kabul edilir.
- **[UT07](backend/unit/test_security.py#L52) Sıfır süreli token hemen geçersiz olmalı → BUG-13.** Kod `if expires_delta:` diyor. Python'da sıfır süre "yanlış"
  sayıldığı için kod varsayılan 30 dakikaya geçiyor. Yalnızca sınır değer denendiği için bulundu.
- **[UT08](backend/unit/test_security.py#L63) Sahte token'lar reddediliyor.** Beş sınıf denenir: anlamsız metin, boş metin, başka anahtarla imzalanmış, kişi bilgisi
  olmayan ve imzasız (`alg: none`) token. Sonuncusu bilinen bir saldırı yöntemidir.

### 4.2 Yetki kontrolü: [test_dependencies.py](backend/unit/test_dependencies.py)

Sınanan kod: `backend/app/core/dependencies.py`. Veritabanı imleci mock'tur; ne döndüreceğini test söyler.

- **[UT09](backend/unit/test_dependencies.py#L19) Geçerli token kullanıcıyı getiriyor.** Taklit veritabanı bir üye döndürür. Dönen kişinin doğru olduğu ve SQL'in silinmiş
  üyeleri elediği kontrol edilir.
- **[UT10](backend/unit/test_dependencies.py#L26) Bozuk token'da veritabanına hiç gidilmiyor.** 401 beklenir. Ayrıca mock'un hiç çağrılmadığına bakılır.
- **[UT11](backend/unit/test_dependencies.py#L34) Token sağlam ama kişi yoksa 401.** Taklit veritabanı boş sonuç döndürür.
- **[UT12](backend/unit/test_dependencies.py#L40) Silinmiş kullanıcı işlem yapamıyor.** `is_deleted=True` verilir, 400 beklenir.
- **[UT13](backend/unit/test_dependencies.py#L47) Yalnızca yönetici geçiyor.** Rol numarası 1, 2, 0 ve boş denenir. Yalnızca 1 geçer, diğerleri 403 alır.

### 4.3 Veri şemaları: [test_schemas.py](backend/unit/test_schemas.py)

Sınanan kod: `backend/app/schemas.py`. Teknik: denklik sınıfları.

- **[UT14](backend/unit/test_schemas.py#L13) Geçerli e-postalar kabul ediliyor.** Basit bir adres ve `+` işaretli, alt alan adlı bir adres.
- **[UT15](backend/unit/test_schemas.py#L19) Geçersiz e-postalar reddediliyor.** Sekiz sınıfın her birinden bir örnek: boş, `@` yok, alan adı yok gibi.
- **[UT16](backend/unit/test_schemas.py#L25) Zorunlu alan eksikse hata.** E-posta, ad ve parola sırayla çıkarılır.
- **[UT17](backend/unit/test_schemas.py#L32) Adres ve telefon isteğe bağlı.** İkisi de verilmeden üye nesnesi oluşturulabilmelidir.
- **[UT18](backend/unit/test_schemas.py#L38) Kitap numarası tam sayı olmalı.** `5` ve `"5"` kabul edilir; `"abc"`, `1.5` ve boş değer reddedilir.

### 4.4 Veritabanı bağlantısı: [test_database.py](backend/unit/test_database.py)

Sınanan kod: `backend/app/database.py`. `psycopg2.connect` mock'tur, gerçek bağlantı açılmaz.

- **[UT19](backend/unit/test_database.py#L29) Bağlantı adresi doğru parçalanıyor.** Tam adres, portsuz adres ve parolasız adres verilir. Kullanıcı, parola, sunucu,
  port ve veritabanı adının doğru ayrıldığına bakılır.
- **[UT20](backend/unit/test_database.py#L34) `.env.example` içindeki adres çalışmalı → BUG-14.** Örnek dosyadaki adres birebir denenir. `postgresql+asyncpg://` ile
  başladığı için kod kullanıcı adını yanlış okuyor.
- **[UT21](backend/unit/test_database.py#L40) Bozuk adres anlaşılır hata veriyor.** Rastgele bir metin verilir, "Failed to connect to database" beklenir.
- **[UT22](backend/unit/test_database.py#L47) Sorunsuz işlem kaydediliyor.** `commit` bir kez çağrılmalı, `rollback` çağrılmamalı, bağlantı kapanmalıdır.
- **[UT23](backend/unit/test_database.py#L56) Hata olursa işlem geri alınıyor.** Bilerek hata fırlatılır. Bu kez `rollback` çağrılmalı, `commit` çağrılmamalıdır.
  Yarım kalmış kayıtları önleyen mekanizma budur.

---

## 5. Entegrasyon testleri (IT)

**Amaç:** API ile gerçek PostgreSQL'in birlikte doğru çalıştığını görmek. Kiralama kuralının bir kısmı SQL'de (`rent_book`)
olduğu için burada mock kullanılmaz.

### 5.1 Veritabanı şeması: [test_database_schema.py](backend/integration/test_database_schema.py)

Rapordaki şema ile `init.sql` karşılaştırılır.

- **[IT01](backend/integration/test_database_schema.py#L12) Başlangıç verisi tam.** Raporda yazan sayılar kontrol edilir: 2 rol, 1 yönetici, 13 kategori, 40 yazar, 41 kitap.
- **[IT02](backend/integration/test_database_schema.py#L30) Kolonlar raporla aynı → `users` için BUG-01.** PostgreSQL'e "bu tabloda hangi kolonlar var?" diye sorulur ve rapordaki
  listeyle karşılaştırılır. `users` tablosunda `delete_date` eksik çıkar.
- **[IT03](backend/integration/test_database_schema.py#L39) Geçersiz stok reddedilmeli → BUG-02.** Negatif stok, negatif mevcut adet ve stoktan büyük mevcut adet eklenir. Raporda üç
  CHECK kısıtı yazdığı için veritabanının reddetmesi beklenir, ama kabul ediyor.
- **[IT04](backend/integration/test_database_schema.py#L46) Sınırdaki geçerli stoklar kabul ediliyor.** (0,0), (1,0) ve (1,1). IT03'ün tamamlayıcısıdır: kısıt eklenirse fazla
  katı olmadığını da gösterir.
- **[IT05](backend/integration/test_database_schema.py#L50) Olmayan yazara kitap eklenemiyor.** 9999 numaralı yazar verilir, yabancı anahtar hatası beklenir.
- **[IT06](backend/integration/test_database_schema.py#L55) Aynı e-posta iki kez eklenemiyor.** Benzersizlik hatası beklenir.

### 5.2 Saklı yordam ve eşzamanlılık: [test_rent_book_procedure.py](backend/integration/test_rent_book_procedure.py)

En yüksek riskli bölüm.

- **[IT07](backend/integration/test_rent_book_procedure.py#L23) Mevcut adet sınırı.** Mevcut 0, 1 ve 2 iken `rent_book` çağrılır. 0'da hata vermeli ve kayıt oluşmamalı; 1 ve 2'de
  stok bir azalmalı, kiralama sayacı bir artmalıdır.
- **[IT08](backend/integration/test_rent_book_procedure.py#L37) Hata olursa hiçbir şey değişmiyor.** Olmayan bir üyeyle kiralama denenir. Kayıt eklenemediği için stok da düşmemelidir.
- **[IT09](backend/integration/test_rent_book_procedure.py#L85) Son kopya iki kişiye verilmemeli → BUG-03.** 1 kopyalı kitabı iki üye aynı anda kiralar. Ayrıntısı aşağıda.
- **[IT10](backend/integration/test_rent_book_procedure.py#L94) Aynı kiralama iki kez iade edilmemeli → BUG-04.** Aynı yöntemle iki iade çakıştırılır. Mevcut adet 1 olmalı, 2 oluyor.

**IT09 adım adım.** "Aynı anda" durumu rastgele denemeyle yakalamak zordur; test bazen geçer, bazen kalır. Bunun yerine
[`_run_overlapping`](backend/integration/test_rent_book_procedure.py#L46) iki veritabanı bağlantısını elle sıraya dizer:

1. A bağlantısı kitabı kiralar ama onaylamaz (`commit` yok). Değişikliği henüz kimse göremez.
2. B bağlantısı ayrı bir iş parçacığında kiralamaya başlar. Mevcut adedi okur ve hâlâ 1 görür.
3. B stoğu azaltmak ister ama A satırı tuttuğu için bekler. Test, B'nin gerçekten beklediğini PostgreSQL'e sorarak doğrular.
4. A onaylar, mevcut adet 0 olur.
5. B kaldığı yerden devam eder ve bir daha azaltır: **-1**.

Beklenen `(1 aktif kiralama, 0 mevcut)`, gerçek sonuç `(2, -1)`. Sıra elle kurulduğu için test her çalıştırmada aynı sonucu verir.

### 5.3 Kiralama API'si: [test_rentals_api.py](backend/integration/test_rentals_api.py)

**Durum geçişi testleri.** Her adımdan sonra üyenin istatistikleri (aktif, gecikmiş, toplam) okunur.

- **[IT11](backend/integration/test_rentals_api.py#L29) Yok → Aktif → İade edildi.** Kitap kiralanır, sonra iade edilir. İstatistikler sırasıyla (0,0,0), (1,0,1) ve (0,0,1)
  olmalı; mevcut adet 1, 0, 1 diye değişmelidir.
- **[IT12](backend/integration/test_rentals_api.py#L45) Aktif → Gecikmiş → İade edildi.** 14 gün beklemek yerine iade tarihi veritabanında düne çekilir. Kiralama gecikmiş
  sayılmalı ve yine de iade edilebilmelidir.
- **[IT13](backend/integration/test_rentals_api.py#L52) İade edilen kitap tekrar iade edilemiyor.** Geçersiz geçiş: 400 beklenir ve stok değişmemelidir.
- **[IT14](backend/integration/test_rentals_api.py#L58) İade edilen kitap yeniden kiralanabiliyor.** Tek kopya kiralanır, ikinci deneme reddedilir, iade edilir, tekrar kiralanır.

**Karar tablosu testi.**

- **[IT15](backend/integration/test_rentals_api.py#L87) İade kuralları, 6 kural.** Dört evet/hayır koşulu ve token durumu parametre olarak verilir, test ortamı buna göre kurulur.
  Beklenen koda ek olarak stoğun **yalnızca** başarılı iadede arttığına bakılır.

  | Kural | Kurulan durum | Beklenen |
  |---|---|---|
  | K1 | Token yok | 401 |
  | K2 | 9999 numaralı kiralama | 404 |
  | K3 | Kiralama başkasının, ben üyeyim | 403 |
  | K4 | Benim, ama zaten iade edilmiş | 400 |
  | K5 | Benim ve aktif | 200 |
  | K6 | Başkasının, ama ben yöneticiyim | 200 |

**Kiralama oluşturma.**

- **[IT16](backend/integration/test_rentals_api.py#L100) İade tarihi 14 gün sonrası.** Yanıttaki iki tarih arasındaki fark ölçülür, 5 saniye pay bırakılır.
- **[IT17](backend/integration/test_rentals_api.py#L105) Tükenmiş kitap kiralanamıyor.** 400, doğru mesaj ve hiç kayıt oluşmaması beklenir.
- **[IT18](backend/integration/test_rentals_api.py#L111) Giriş yapmadan kiralanamıyor.** 401.
- **[IT19](backend/integration/test_rentals_api.py#L115) Bozuk istek reddediliyor.** Boş gövde, metin ve boş değer gönderilir; 422 beklenir.
- **[IT20](backend/integration/test_rentals_api.py#L119) Silinmiş kitap kiralanamamalı → BUG-05.** Yönetici kitabı siler, kitap sayfası 404 verir. Üye yine de kiralamayı dener ve
  sistem kabul eder.
- **[IT21](backend/integration/test_rentals_api.py#L126) Olmayan kitap için 404 → BUG-09.** 9999 numaralı kitap denenir. "Stokta yok" deniyor, oysa kitap hiç yok.

**Listeler.**

- **[IT22](backend/integration/test_rentals_api.py#L131) Herkes yalnızca kendi kiralamasını görüyor.** İki üyeye kiralama verilir, birinin listesinde diğerininki olmamalıdır.
- **[IT23](backend/integration/test_rentals_api.py#L139) Yönetici hepsini ayrıntılı görüyor.** Üyenin e-postası, kitabın yazarı ve kategorisi yanıtta dolu gelmelidir.
- **[IT24](backend/integration/test_rentals_api.py#L148) Gecikme sınırı.** İade tarihi 1 dakika önce olan gecikmiş sayılır, 1 dakika sonra olan sayılmaz.

### 5.4 Kayıt ve giriş: [test_auth_api.py](backend/integration/test_auth_api.py)

- **[IT25](backend/integration/test_auth_api.py#L12) Kayıt çalışıyor.** 201 beklenir. Yanıtta parola veya özeti geçmemeli, kişi üye rolüyle kaydedilmelidir.
- **[IT26](backend/integration/test_auth_api.py#L19) Kayıtlı e-posta reddediliyor.** 400 ve "Email already registered".
- **[IT27](backend/integration/test_auth_api.py#L23) Kimse kendini yönetici yapamıyor.** Kayıt isteğine gizlice `role_id: 1` eklenir. Kişi yine üye olmalıdır.
- **[IT28](backend/integration/test_auth_api.py#L29) Boş ad ve parola reddedilmeli → BUG-07.** Arayüzde bu alanlar zorunlu, ama API'ye doğrudan istek atılınca kabul ediliyor.
- **[IT29](backend/integration/test_auth_api.py#L39) Uzunluk sınırları → BUG-06.** Telefon 19, 20, 21 ve ad 254, 255, 256 karakter. Sınırın üstünde anlaşılır bir hata
  beklenirken sunucu 500 veriyor.
- **[IT30](backend/integration/test_auth_api.py#L63) Giriş karar tablosu.** E-posta yok, parola yanlış, hesap silinmiş, her şey doğru. İki giriş adresinde de denenir. Başarılı
  girişte alınan token ile profil açılabilmelidir.
- **[IT31](backend/integration/test_auth_api.py#L73) Hata mesajı bilgi sızdırmıyor.** Yanlış parola ile olmayan e-posta aynı mesajı vermelidir. Farklı olsa kimin üye olduğu
  denenerek bulunabilirdi.
- **[IT32](backend/integration/test_auth_api.py#L78) SQL enjeksiyonu işe yaramıyor.** E-posta yerine `' OR '1'='1' --` yazılır, 401 beklenir.

### 5.5 Yetkilendirme: [test_access_control.py](backend/integration/test_access_control.py)

- **[IT33](backend/integration/test_access_control.py#L22) Yönetici işlemleri, 24 test.** 8 işlem üç rolle denenir: girişsiz 401, üye 403, yönetici başarılı. Listeye yeni bir işlem
  eklemek tek satırdır.
- **[IT34](backend/integration/test_access_control.py#L34) Üye sayfaları giriş istiyor.** Dört adres önce tokensız (401), sonra token ile (200) açılır.
- **[IT35](backend/integration/test_access_control.py#L40) Herkese açık sayfalar açık.** Sekiz adres girişsiz açılabilmelidir. Yetki kontrolü yanlışlıkla fazla genişlerse bunu yakalar.
- **[IT36](backend/integration/test_access_control.py#L44) Silinmiş üyenin eski token'ı çalışmıyor.** Token süresi dolmamış olsa bile 401 beklenir.
- **[IT66](backend/integration/test_access_control.py#L49) Beklenmeyen hata iç bilgi göstermemeli → BUG-22.** Veritabanı bağlantısı bilerek "gizli-ayrinti" diyen bir hatayla
  değiştirilir. Yanıtta bu metin ve Python'un hata dökümü görünmemelidir, ama görünüyor.

### 5.6 Kitaplar: [test_books_api.py](backend/integration/test_books_api.py)

**Listeleme ve arama.**

- **[IT37](backend/integration/test_books_api.py#L27) Filtreler doğru çalışıyor.** Sekiz durum: küçük harf, adın bir kısmı, sonuçsuz arama, yazar, kategori, birleşik filtreler
  ve SQL enjeksiyonu metni. Dönen kitap adları birebir karşılaştırılır.
- **[IT38](backend/integration/test_books_api.py#L30) Filtre yoksa hepsi geliyor.** 41 kitap.
- **[IT39](backend/integration/test_books_api.py#L34) README'deki filtre çalışmalı → BUG-10.** README `category_id` diyor, kod `categorie_id` bekliyor. Yanlış ad sessizce yok
  sayılıyor ve 41 kitabın hepsi dönüyor.
- **[IT40](backend/integration/test_books_api.py#L38) Yazar adıyla arama → BUG-12.** "Orwell" aranınca 1984 gelmeli. Arama kutusu bunu vaat ediyor, ama yalnızca kitap adına
  bakılıyor.
- **[IT41](backend/integration/test_books_api.py#L43) Kitap detayı.** İlk ve son kitap (1, 41) açılır; 0 ve 9999 için 404; "abc" için 422.
- **[IT42](backend/integration/test_books_api.py#L49) İlk 10 listeleri.** Tabloda 9, 10 ve 11 kitap varken iki liste de en çok 10 kayıt döndürmelidir.
- **[IT43](backend/integration/test_books_api.py#L56) Top 10 doğru sıralı.** 50 ve 99 kez kiralanmış iki kitap ve 500 kez kiralanmış ama silinmiş bir kitap eklenir. Çok
  kiralanan önce gelmeli, silinmiş olan hiç görünmemelidir.

**Kitap ekleme.**

- **[IT44](backend/integration/test_books_api.py#L67) Geçerli kitap ekleniyor.** 201 gelir, resme `.png` uzantılı bir adres verilir ve kitap aramada çıkar.
- **[IT45](backend/integration/test_books_api.py#L74) Olmayan yazar veya kategoriyle eklenemiyor.** 404.
- **[IT46](backend/integration/test_books_api.py#L78) Yanlış türde değer reddediliyor.** Stok "abc" veya "1.5", sayfa boş, ad boş; 422 beklenir.
- **[IT47](backend/integration/test_books_api.py#L81) Kapak resmi zorunlu.** Resimsiz istek 422 alır.
- **[IT48](backend/integration/test_books_api.py#L97) Sınır değerler, 11 test → BUG-02, 06, 07.** Dört geçerli sınır (stok 0, sayfa 1, bugün+10 yılı, 255 karakterlik ad) kabul
  edilir. Yedi geçersiz değer reddedilmeliyken hiçbiri düzgün reddedilmiyor: altısı kaydediliyor, 256 karakterlik ad ise 500 veriyor.
- **[IT49](backend/integration/test_books_api.py#L109) Kapak dosyası denetlenmeli → BUG-08.** Tam 5 MB PNG kabul edilir. 5 MB + 1 bayt ve HTML dosyası reddedilmeliyken kabul
  ediliyor.

**Düzenleme ve silme.**

- **[IT50](backend/integration/test_books_api.py#L117) Kitap düzenlenebilmeli → BUG-11.** Rapor bu özelliği sayıyor, API'de karşılığı yok (405).
- **[IT51](backend/integration/test_books_api.py#L122) Silme yumuşak.** Kitap listeden ve detaydan kalkar, ama satır veritabanında "silindi" işareti ve tarihiyle durur.
- **[IT52](backend/integration/test_books_api.py#L129) Olmayan kitap silinemiyor.** 404.
- **[IT53](backend/integration/test_books_api.py#L132) Kiradaki kitap silinse de iade edilebiliyor.** Aksi halde üye kitabı geri veremezdi.

### 5.7 Yazarlar ve kategoriler: [test_authors_categories_api.py](backend/integration/test_authors_categories_api.py)

Kurallar aynı olduğu için her test ikisi için de çalışır.

- **[IT54](backend/integration/test_authors_categories_api.py#L9) Ekleniyor ve listede görünüyor.**
- **[IT55](backend/integration/test_authors_categories_api.py#L15) Aynı ad ikinci kez eklenemiyor.** 400.
- **[IT56](backend/integration/test_authors_categories_api.py#L22) Boş ad reddedilmeli → BUG-07.** Arayüz boşlukları kontrol ediyor, API etmiyor.
- **[IT57](backend/integration/test_authors_categories_api.py#L32) Silme karar tablosu.** Kayıt yoksa 404, bağlı kitabı varsa 400, kitabı yoksa 204. Tablodaki satır sayısının da
  yalnızca başarılı silmede azaldığına bakılır.

### 5.8 Kullanıcılar: [test_users_api.py](backend/integration/test_users_api.py)

- **[IT58](backend/integration/test_users_api.py#L7) Profil doğru geliyor.** Rol bilgisi var, parola özeti yok.
- **[IT59](backend/integration/test_users_api.py#L20) Profil güncelleme.** Yalnız adres, yalnız telefon, ikisi, hiçbiri ve boş adres. Gönderilmeyen alan değişmemelidir.
- **[IT60](backend/integration/test_users_api.py#L26) Profilden rol veya e-posta değiştirilemiyor.** İstek içine eklenir, veritabanında değişmediği görülür.
- **[IT61](backend/integration/test_users_api.py#L33) Telefon uzunluğu → BUG-06.** 20 karakter kabul edilir, 21 karakter 500 veriyor.
- **[IT62](backend/integration/test_users_api.py#L39) Üye hesabını silebilmeli → BUG-01.** 204 ve ardından profilin 401 vermesi beklenir, ama silme isteği 500 veriyor.
- **[IT63](backend/integration/test_users_api.py#L45) Yönetici üye silebilmeli → BUG-01.** Aynı neden: `delete_date` kolonu yok.
- **[IT64](backend/integration/test_users_api.py#L50) Olmayan üye silinemiyor.** 404. Bu geçer, çünkü kod eksik kolona gelmeden önce durur.
- **[IT65](backend/integration/test_users_api.py#L54) Silinmiş üyeler listede yok.** Biri silinmiş iki üye oluşturulur, listede yalnızca silinmemiş olan görünmelidir.

---

## 6. Arayüz testleri (FT)

**Amaç:** React bileşenlerinin doğru şeyi gösterdiğini ve doğru isteği attığını görmek.

Gerçek tarayıcı yoktur; `jsdom` adlı taklit tarayıcı kullanılır. API de taklittir: `mockApi` her adrese hazır yanıt verir. Testler
ekrana bir kullanıcı gibi bakar, yani düğmeyi üzerindeki yazıyla bulup tıklar.

### 6.1 Bileşenler: [components.test.jsx](frontend/specs/components.test.jsx)

- **[FT01](frontend/specs/components.test.jsx#L20) Kitap kartı stoğa göre değişiyor.** Stok varsa RENT NOW, yoksa pasif NOT AVAILABLE ve "Sold Out" etiketi.
- **[FT02](frontend/specs/components.test.jsx#L28) Hepsi kirada olan kitap kiralanabilir görünmemeli → BUG-15.** Stok 3, mevcut 0 verilir. Kart `available_count` yerine
  `stock` değerine baktığı için RENT NOW gösteriyor.
- **[FT03](frontend/specs/components.test.jsx#L37) Kapak adresi doğru.** Dış bağlantı olduğu gibi kullanılır, yüklenen dosyanın başına API adresi eklenir, resim yoksa yedek
  resim konur.
- **[FT04](frontend/specs/components.test.jsx#L42) Boş veriyle çökmüyor.** Kitap yerine boş değer verilir, "No Book Data!" beklenir.
- **[FT05](frontend/specs/components.test.jsx#L54) Menü role göre değişiyor.** Karar tablosu: girişsiz "Sign In", üye "Logout", yönetici ek olarak "Admin Panel" görür.
- **[FT06](frontend/specs/components.test.jsx#L61) Arama metni iletiliyor.** Kutuya "dune" yazılıp Enter'a basılır.
- **[FT07](frontend/specs/components.test.jsx#L70) Yazar listesi süzülüyor.** "ORW" yazınca George Orwell kalır, anlamsız metinde "No authors found" çıkar.
- **[FT08](frontend/specs/components.test.jsx#L91) Başarılı giriş.** Doğru istek gider, token tarayıcıya kaydedilir, pencere kapanır.
- **[FT09](frontend/specs/components.test.jsx#L101) Hatalı giriş.** Mesaj çıkar, token kaydedilmez.
- **[FT10](frontend/specs/components.test.jsx#L119) Başarılı kayıt mesajı görünüyor.**
- **[FT11](frontend/specs/components.test.jsx#L125) Kayıtlı e-posta hatası kullanıcıya gösteriliyor.**
- **[FT12](frontend/specs/components.test.jsx#L131) `a@b` ile kayıtta form kalmalı → BUG-16.** Tarayıcı `a@b` adresini geçerli sayar, FastAPI saymaz ve hata olarak metin
  yerine **dizi** döndürür. React diziyi ekrana basamaz ve bileşen çöker. Test, çökmeyi `CrashDetector` adlı sarmalayıcıyla yakalar.

### 6.2 Sayfalar: [pages.test.jsx](frontend/specs/pages.test.jsx)

- **[FT13](frontend/specs/pages.test.jsx#L24) Ana sayfa doğru isteği atıyor.** Beş seçim denenir: ana sayfa, tümü, kategori, yazar, arama. İstek adresi ve başlık
  karşılaştırılır. Aramada `a&b` kullanılır, çünkü `&` adreste özel anlam taşır ve `%26` olarak kodlanmalıdır.
- **[FT14](frontend/specs/pages.test.jsx#L31) Sunucu hatasında mesaj çıkıyor.** Taklit API 500 döndürür.
- **[FT15](frontend/specs/pages.test.jsx#L49) Girişsiz kiralamada uyarı.** Uyarı görünmeli ve sunucuya **hiç** istek gitmemelidir.
- **[FT16](frontend/specs/pages.test.jsx#L56) Son kopya kiralanınca ekran güncelleniyor.** Stok 0 olur, düğme OUT OF STOCK yazıp pasifleşir.
- **[FT17](frontend/specs/pages.test.jsx#L66) Tükenmiş kitapta düğme pasif.**
- **[FT18](frontend/specs/pages.test.jsx#L71) Sunucu reddederse nedeni görünüyor.** Ekrandaki stok da düşmemelidir.
- **[FT19](frontend/specs/pages.test.jsx#L92) Profilde kiralamalar ayrılıyor.** Zamanında, gecikmiş ve iade edilmiş üç kayıt verilir. Yalnızca gecikmiş olan
  kırmızıdır, iade edilende düğme yoktur.
- **[FT20](frontend/specs/pages.test.jsx#L105) İade edilen kitap geçmişe taşınıyor.** Return Book'a basılır.
- **[FT21](frontend/specs/pages.test.jsx#L114) Profil kaydediliyor.** Adres değiştirilip Save'e basılır; giden istek ve başarı mesajı kontrol edilir.
- **[FT22](frontend/specs/pages.test.jsx#L126) Cancel değişikliği geri almalı → BUG-17.** Adrese ek yazılıp Cancel'a basılır. Eski adres beklenirken yazılan metin kalıyor.

### 6.3 Yönetim paneli: [admin.test.jsx](frontend/specs/admin.test.jsx)

Kitap formu sınır değer analiziyle sınanır. Form tarayıcı denetimi atlanarak gönderilir, böylece panelin kendi JavaScript kuralları
çalışır.

- **[FT23](frontend/specs/admin.test.jsx#L52) Geçerli sınırlar kabul ediliyor.** Stok 0, sayfa 1, yıl 0, yıl bugün+10, resim tam 5 MB.
- **[FT24](frontend/specs/admin.test.jsx#L67) Geçersiz değerler reddediliyor.** Sekiz değer: örneğin sayfa 0, yıl bugün+11, PDF dosyası, 5 MB + 1 bayt. Her birinde doğru
  mesaj çıkmalı ve istek gitmemelidir.
- **[FT25](frontend/specs/admin.test.jsx#L73) Yeni kitapta mevcut adet stoğa eşit.** Stok 7 girilince ikisi de 7 gönderilir.
- **[FT26](frontend/specs/admin.test.jsx#L81) Sayı alanına harf yazılamıyor.** `-a4b` yazılır, alanda yalnızca `4` kalır.
- **[FT27](frontend/specs/admin.test.jsx#L92) Üye panele giremiyor.** "Access denied" yazısı beklenir.
- **[FT28](frontend/specs/admin.test.jsx#L97) İstatistikler doğru.** 4 kitap ve 4 kiralama verilir (2 zamanında, 1 gecikmiş, 1 iade edilmiş). Beklenen: 3 aktif, 1 gecikmiş.
- **[FT29](frontend/specs/admin.test.jsx#L114) Silmeden önce onay soruluyor.** "Evet" denirse bir istek gider, "hayır" denirse hiç gitmez.

### 6.4 Tüm uygulama: [app.test.jsx](frontend/specs/app.test.jsx)

Tek sayfa değil, sayfalar arası geçiş sınanır.

- **[FT30](frontend/specs/app.test.jsx#L19) Oturum geri yükleniyor.** Tarayıcıda kayıtlı token varsa üye girişli başlar, Logout token'ı siler.
- **[FT31](frontend/specs/app.test.jsx#L26) Süresi dolmuş token temizleniyor.** API 401 döndürünce token silinir ve "Sign In" görünür.
- **[FT32](frontend/specs/app.test.jsx#L36) Kaydedilen adres kalıcı olmalı → BUG-18.** Adres kaydedilir, ana sayfaya gidilir, profile dönülür. Eski adres görünüyor.
  Veritabanı doğru; sorun uygulamanın hafızasındaki üye bilgisinin yenilenmemesi.
- **[FT33](frontend/specs/app.test.jsx#L51) `/admin` doğrudan açılabilmeli → BUG-19.** Sayfa açıldığında kim olduğun henüz yüklenmemiştir. Kod bunu "yönetici değil"
  sanıp ana sayfaya atıyor.
- **[FT34](frontend/specs/app.test.jsx#L57) Logo ana sayfayı getirmeli → BUG-20.** Logoya basınca Top 10 bölümü kayboluyor.

---

## 7. Sistem testleri (ST)

**Amaç:** Tüm parçalar birlikteyken sistemin çalıştığını görmek. Dosya: [system.spec.js](e2e/specs/system.spec.js)

Playwright gerçek Chrome'u açar; tıklar, yazar, bekler. Arkada nginx, React, FastAPI ve PostgreSQL gerçekten çalışır. Arayüzde API
adresi 8000 portuna sabitlenmiş olduğu için istekler tarayıcı içinde test sunucusuna (18000) yönlendirilir. Kapak resimleri
internetten değil hazır küçük bir resimden gelir, böylece testler internete bağlı olmaz.

- **[ST01](e2e/specs/system.spec.js#L6) Katalog tam.** Ekrandaki kart sayısı API'nin döndürdüğü kitap sayısına eşit olmalı, Top 10 görünmelidir.
- **[ST02](e2e/specs/system.spec.js#L13) Baştan sona kiralama.** Kayıt ol, giriş yap, kitap aç, kirala, profile git, iade et. Kiralama ve iadeden sonra stok API'den
  de okunur. Yani ekranın söylediği ile veritabanı karşılaştırılır.
- **[ST03](e2e/specs/system.spec.js#L40) İki kullanıcı ve son kopya.** B kitabın sayfasını açar, bu sırada A son kopyayı alır. B'nin ekranı hâlâ "RENT NOW" der;
  bastığında "out of stock" görmelidir. IT09'dan farkı: burada istekler çakışmaz, art arda gelir. Bu durum doğru çalışıyor.
- **[ST04](e2e/specs/system.spec.js#L52) Yönetici kitap ekliyor ve siliyor.** Form doldurulur, gerçek bir PNG yüklenir. Resmin tarayıcıda gerçekten açıldığına
  bakılır. Kitap silinince API 404 vermelidir.
- **[ST05](e2e/specs/system.spec.js#L83) Üye `/admin` adresine giremiyor.** Adres elle yazılır, ana sayfaya yönlenir.
- **[ST06](e2e/specs/system.spec.js#L90) Yenileyince panelde kalmalı → BUG-19.** FT33'ün gerçek tarayıcıdaki kanıtı.
- **[ST07](e2e/specs/system.spec.js#L100) `a@b` ile sayfa ayakta kalmalı → BUG-16.** FT12'nin gerçek tarayıcıdaki kanıtı. API'nin 422 döndürdüğü görülür, ardından
  sayfanın içi tamamen boşalır. [Ekran görüntüsü](results/ekran-goruntuleri/BUG-16.png)
- **[ST08](e2e/specs/system.spec.js#L114) Sağlık kontrolü başarılı olmalı → BUG-21.** Dockerfile'daki kontrol komutu konteynerin içinde çalıştırılır. `localhost`
  IPv6'ya çözülüyor, nginx ise yalnızca IPv4 dinliyor.
- **[ST09](e2e/specs/system.spec.js#L119) API dokümantasyonu açılıyor.** Temel adreslerin listede olduğuna bakılır.
- **[ST10](e2e/specs/system.spec.js#L126) Oturum yenilemede korunuyor.** Çıkış yapıldıktan sonra sayfa yenilenince oturum geri gelmemelidir.

---

## 8. Kabul testleri (KT)

**Amaç:** "Söz verilen ürün bu mu?" sorusuna cevap vermek. Dosya: [acceptance.spec.js](e2e/specs/acceptance.spec.js)

Sistem testiyle aynı araçları kullanır, ama bakış açısı farklıdır: senaryolar CENG 301 raporundaki özellik listesinden gelir ve kullanıcı
diliyle yazılır (diyelim ki, eğer, o zaman).

**Ziyaretçi**

- **[KT01](e2e/specs/acceptance.spec.js#L18) Arama ve süzme.** "hobbit" arar, Poetry kategorisini seçer, Stephen King'i seçer. Her adımda yalnızca ilgili kitaplar kalmalıdır.
- **[KT02](e2e/specs/acceptance.spec.js#L38) Yazar adıyla arama → BUG-12.** "Orwell" arar, kitap bulamaz.
- **[KT03](e2e/specs/acceptance.spec.js#L45) Girişsiz kiralayamıyor.** Giriş yapması istenir.

**Üye**

- **[KT04](e2e/specs/acceptance.spec.js#L53) Kitap kiralıyor ve iade tarihini görüyor.** Profilindeki tarihin 14 gün sonrası olduğu kontrol edilir.
- **[KT05](e2e/specs/acceptance.spec.js#L74) Adresini güncelliyor.** Sayfa yenilendikten sonra da yeni adres görünmelidir. FT32'den farkı: yenileme bilgiyi sunucudan
  tekrar aldığı için burada sorun çıkmaz.
- **[KT06](e2e/specs/acceptance.spec.js#L85) Tükenmiş kitap katalogda belli olmalı → BUG-15.** Tek kopya kiralanır, kart yine RENT NOW gösterir.
  [Ekran görüntüsü](results/ekran-goruntuleri/BUG-15.png)
- **[KT07](e2e/specs/acceptance.spec.js#L95) Hesabını silebilmeli → BUG-01.** Arayüzde bu iş için düğme olmadığından istek doğrudan API'ye atılır.

**Yönetici**

- **[KT08](e2e/specs/acceptance.spec.js#L102) Panelde güncel bilgi görüyor.** Paneldeki sayılar API'den hesaplananlarla karşılaştırılır; yeni kiralama ve yeni üye
  tablolarda aranır.
- **[KT09](e2e/specs/acceptance.spec.js#L121) Kitabı düzenleyebilmeli → BUG-11.** Dune satırında düzenleme düğmesi aranır, yalnızca Delete vardır.

---

## 9. Statik test

Kodu çalıştırmadan yapılan inceleme iki yolla yapıldı.

**Okuyarak.** Rapor, README ve kod yan yana kondu. En ağır hata (BUG-01) böyle fark edildi: `users.py` `delete_date` kolonuna yazıyor,
`init.sql`'de böyle bir kolon yok. Sonra IT62 ile doğrulandı. Tüm bulgular rapordaki S1-S10 tablosundadır.

**Araçla.**

| Araç | Neye bakar? | Sonuç |
|---|---|---|
| ESLint | React kod kuralları | 4 hata, 2 uyarı; hepsi küçük |
| pyflakes | Kullanılmayan Python kodu | 17 uyarı, çoğu kullanılmayan import |
| Bandit | Python güvenlik açıkları | 2 SQL uyarısı, ikisi de yanlış alarm |

---

## 10. Kendin dene

Docker Desktop açık olmalı.

```bash
cd Ceng301/tests
./run_tests.sh                               # hepsi
./run_tests.sh backend -k IT15               # tek bir backend testi
./run_tests.sh frontend -t FT12              # tek bir arayüz testi
./run_tests.sh e2e -g ST02                   # tek bir sistem testi
SHOW_BUGS=1 ./run_tests.sh backend -k IT09   # hatayı gerçek mesajıyla gör
```

Son komutun çıktısı (kısaltıldı):

```text
test_IT09_son_kopya_ayni_anda_iki_kisiye_verilmemeli FAILED
    assert (active, db.book(book)["available_count"]) == (1, 0)
E   AssertionError: assert (2, -1) == (1, 0)
```

Nasıl okunur? `==` işaretinin **solu** gerçekte olan, **sağı** beklenendir. 1 kiralama ve 0 mevcut beklendi; 2 kiralama ve -1 mevcut çıktı.

Tarayıcıyı izlemek istersen test ortamını açık bırakıp Playwright'ı pencereli çalıştır:

```bash
KEEP_UP=1 ./run_tests.sh e2e -g ST02
cd e2e && npx playwright test -g ST02 --headed
```

Bitince ortamı kapat:

```bash
cd .. && docker compose -f docker-compose.test.yml --profile e2e down
```
