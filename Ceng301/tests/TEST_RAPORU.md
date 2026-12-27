# Wizard's Shelf Kütüphane Yönetim Sistemi: Test Raporu

**Hazırlayan:** _(ad soyad, öğrenci no)_

## Özet

| | |
|---|---|
| Tasarlanan test durumu | 142 |
| Çalıştırılan test (parametrelerle birlikte) | 302 |
| Geçen | 255 |
| Hata ortaya çıkaran | 47 |
| Bulunan farklı hata | 22 (1 kritik, 6 yüksek, 8 orta, 7 düşük) |
| Backend kod kapsamı (satır + dal) | %96 |

En önemli üç bulgu:

1. Kullanıcı silme özelliği hiç çalışmıyor, çünkü kodun kullandığı kolon veritabanında yok (BUG-01).
2. Son kopya aynı anda iki kişiye kiralanabiliyor ve stok -1'e düşüyor (BUG-03).
3. Kayıt formuna `a@b` gibi bir e-posta yazılınca bütün sayfa boşalıyor (BUG-16).

## 1. Projenin tanıtımı

Wizard's Shelf, CENG 301 dersi için geliştirilmiş web tabanlı bir kütüphane yönetim sistemidir.

- **Ziyaretçi** kitapları listeler, arar, kategori ve yazara göre süzer.
- **Üye** kayıt olur, giriş yapar, 14 günlüğüne kitap kiralar, iade eder, profilini günceller.
- **Yönetici** kitap, yazar ve kategori ekleyip siler; kiralamaları, üyeleri ve istatistikleri izler.

| Katman | Teknoloji |
|---|---|
| Arayüz | React, Vite, nginx |
| API | FastAPI (Python 3.11), JWT, bcrypt |
| Veritabanı | PostgreSQL 15, `rent_book` saklı yordamı |
| Dağıtım | Docker Compose |

Beklenen sonuçlar koddan değil şu kaynaklardan alındı: proje raporu (`docs/`), README ve arayüzde yazan kurallar.
Kod ile bu kaynaklar çeliştiğinde durum hata olarak kaydedildi.

## 2. Risk analizi: önce neyi test etmeliyiz?

Risk puanı = olasılık (1-5) x etki (1-5). Olasılık, kodun karmaşıklığına ve gördüğümüz koruma eksikliğine göre verildi.

| Öncelik | Risk | Olasılık | Etki | Puan | Neden? | Testler | Sonuç |
|---|---|---|---|---|---|---|---|
| 1 | Stok ile kiralama kayıtlarının tutarsızlaşması | 4 | 5 | **20** | Sistemin ana işi. İki tablo birlikte değişiyor, kilit yok | IT03, IT07-IT15, ST03 | BUG-02, 03, 04, 05 |
| 2 | Yetkisiz erişim ve bilgi sızması | 3 | 5 | **15** | Yönetici işlemleri veri siler; kişisel veri var | UT04-UT13, IT27, IT30-IT36, IT66 | Yetkilendirme sağlam, BUG-22 |
| 3 | Geçersiz verinin kaydedilmesi | 4 | 3 | **12** | Kurallar yalnızca arayüzde; API doğrudan çağrılabilir | IT28, IT29, IT48, IT49, IT56 | BUG-06, 07, 08 |
| 4 | Kayıt ve girişin çalışmaması | 2 | 5 | **10** | Üyelik olmadan hiçbir işlem yapılamaz | IT25-IT32, FT08-FT12, ST07 | BUG-16 |
| 5 | Veritabanı şemasının koda uymaması | 3 | 3 | **9** | ORM yok, SQL elle yazılıyor | IT01-IT06, IT62, IT63 | BUG-01 |
| 6 | Arayüzün yanlış bilgi göstermesi | 3 | 2 | **6** | Veri kaybı yok ama kullanıcıyı yanıltır | FT01-FT07, FT13-FT34 | BUG-15, 17, 18, 19, 20 |
| 7 | Arama ve listelemenin yanlış sonuç vermesi | 2 | 2 | **4** | Salt okunur, etkisi sınırlı | IT37-IT43, KT01, KT02 | BUG-10, 12 |

Test çabası bu sıraya göre dağıtıldı. Eşzamanlılık testleri ve üç karar tablosu ilk iki risk içindir.
En ağır hataların çoğu birinci riskte çıktı. Beşinci sıradaki şema riskini ise düşük tahmin etmişiz: tek kritik hata oradan geldi.

## 3. Kullanılan teknikler

| Teknik | Nerede kullanıldı? | Neden bu teknik? |
|---|---|---|
| Denklik sınıfları | E-posta, token, arama filtreleri, form alanları | Girdi uzayı sonsuz; her sınıftan bir örnek yeterli |
| Sınır değer analizi | Mevcut adet, metin uzunlukları, sayfa, yıl, 5 MB resim, gecikme tarihi, ilk 10 listesi | Hatalar `>` ve `>=` gibi karşılaştırmaların sınırında toplanır |
| Karar tablosu | İade, giriş, rol yetkileri, yazar/kategori silme, menü ve kiralama düğmesi | Sonuç birden çok koşulun birleşimine bağlı |
| Durum geçişi | Kiralama kaydının yaşam döngüsü | Aynı istek (iade) kaydın durumuna göre farklı sonuç verir |
| Birim testi | `security`, `dependencies`, `schemas`, `database`, React bileşenleri | Hızlı; hatanın yerini doğrudan gösterir |
| Entegrasyon testi | API + gerçek PostgreSQL + saklı yordam | İş kuralının bir kısmı SQL'de, mock ile sınanamaz |
| Sistem testi | nginx + React + API + veritabanı, gerçek Chrome | Parçalar ayrı ayrı doğru olsa da birlikte bozulabilir |
| Kabul testi | Rapordaki kullanıcı ve yönetici özellikleri | "Doğru ürünü mü yaptık?" sorusunu yanıtlar |
| Statik test | Rapor, README ve kod incelemesi; ESLint, pyflakes, Bandit | Kod çalıştırılmadan bulunabilecek hatalar en ucuz olanlardır |

## 4. Test tasarımı

### 4.1 Denklik sınıfları

| Girdi | Geçerli sınıflar | Geçersiz sınıflar | Test |
|---|---|---|---|
| E-posta | basit; artı işaretli ve alt alan adlı | boş, `@` yok, alan adı yok, kullanıcı adı yok, nokta yok, boşluklu, çift `@`, null | UT14, UT15 |
| Token | geçerli imza ve süre | biçimsiz, boş, başka anahtarla imzalı, `sub` alanı yok, `alg: none` | UT04, UT08 |
| Kitap filtresi | küçük harf, kısmi ad, yazar, kategori, birleşik | sonuçsuz arama, SQL enjeksiyonu metni | IT37 |
| Kapak dosyası | PNG | HTML dosyası | IT49 |

### 4.2 Sınır değer analizi

| Alan | Kural (kaynak) | Denenen değerler | Test | Sonuç |
|---|---|---|---|---|
| Mevcut adet | > 0 ise kiralanır (`rent_book`) | **0**, 1, 2 | IT07 | Geçti |
| Stok | `stock >= 0` (rapor) | **-1**, 0 | IT03, IT04, IT48 | BUG-02 |
| Mevcut adet ve stok | `available_count <= stock` (rapor) | eşit, **bir fazla** | IT03, IT04, IT48 | BUG-02 |
| Telefon | 20 karakter (`VARCHAR(20)`) | 19, 20, **21** | IT29, IT61 | BUG-06 |
| Ad | 255 karakter (`VARCHAR(255)`) | 254, 255, **256** | IT29, IT48 | BUG-06 |
| Sayfa sayısı | en az 1 (arayüz) | **0**, 1 | FT23, FT24, IT48 | Arayüz geçti, API BUG-07 |
| Yayın yılı | 0 ile bugün+10 arası (arayüz) | **-1**, 0, bugün+10, **bugün+11** | FT23, FT24, IT48 | Arayüz geçti, API BUG-07 |
| Kapak resmi | en çok 5 MB (arayüz) | 5 MB, **5 MB + 1 bayt** | FT23, FT24, IT49 | Arayüz geçti, API BUG-08 |
| Gecikme | `due_date < şimdi` | 1 dk önce, 1 dk sonra | IT24 | Geçti |
| İlk 10 listesi | en çok 10 kayıt | 9, 10, 11 kitap | IT42 | Geçti |
| Token ömrü | süre dolunca geçersiz | -1 sn, **0 sn**, 60 sn | UT06, UT07 | BUG-13 |

Kalın değerler reddedilmesi gerekenlerdir.

### 4.3 Karar tabloları

**Kitap iadesi** (`POST /rentals/{id}/return`, IT15)

| Koşul | K1 | K2 | K3 | K4 | K5 | K6 |
|---|---|---|---|---|---|---|
| Token geçerli mi? | H | E | E | E | E | E |
| Kiralama var mı? | - | H | E | E | E | E |
| Kendi kiralaması mı? | - | - | H | E | E | H |
| Yönetici mi? | - | - | H | - | - | E |
| Zaten iade edilmiş mi? | - | - | - | E | H | H |
| **Beklenen** | 401 | 404 | 403 | 400 | 200 | 200 |
| **Stok artar mı?** | H | H | H | H | E | E |
| **Sonuç** | Geçti | Geçti | Geçti | Geçti | Geçti | Geçti |

**Giriş** (`/auth/login` ve `/auth/login/form`, IT30)

| Koşul | K1 | K2 | K3 | K4 |
|---|---|---|---|---|
| E-posta kayıtlı mı? | H | E | E | E |
| Parola doğru mu? | - | H | E | E |
| Hesap silinmiş mi? | - | - | E | H |
| **Beklenen** | 401 | 401 | 401 | 200 ve token |
| **Sonuç** | Geçti | Geçti | Geçti | Geçti |

**Yönetici işlemleri** (8 uç nokta x 3 rol = 24 test, IT33)

| Rol | Girişsiz | Üye | Yönetici |
|---|---|---|---|
| **Beklenen** | 401 | 403 | Başarılı (200/201/204) |
| **Sonuç** | Geçti | Geçti | Geçti |

**Yazar ve kategori silme** (IT57)

| Koşul | K1 | K2 | K3 |
|---|---|---|---|
| Kayıt var mı? | H | E | E |
| Bağlı kitabı var mı? | - | E | H |
| **Beklenen** | 404 | 400 | 204 |
| **Sonuç** | Geçti | Geçti | Geçti |

### 4.4 Durum geçişi: kiralama kaydı

```mermaid
stateDiagram-v2
    [*] --> Aktif: kirala [mevcut > 0]
    Aktif --> Gecikmiş: 14 gün doldu
    Aktif --> İadeEdildi: iade
    Gecikmiş --> İadeEdildi: iade
    İadeEdildi --> [*]
```

| Başlangıç | Olay | Beklenen | Test | Sonuç |
|---|---|---|---|---|
| Yok | kirala, mevcut > 0 | Aktif, stok 1 azalır | IT11 | Geçti |
| Yok | kirala, mevcut = 0 | Reddedilir (400), kayıt oluşmaz | IT17 | Geçti |
| Yok | kirala, kitap silinmiş | Reddedilir | IT20 | **BUG-05** |
| Aktif | süre dolar | Gecikmiş | IT12 | Geçti |
| Aktif | iade | İade edildi, stok 1 artar | IT11 | Geçti |
| Gecikmiş | iade | İade edildi | IT12 | Geçti |
| İade edildi | iade | Reddedilir (400), stok değişmez | IT13 | Geçti |
| Aktif | aynı anda iki iade | Yalnızca biri kabul edilir | IT10 | **BUG-04** |

## 5. Test durumları

"Sonuç" sütununda hata numarası varsa test o hatayı ortaya çıkarmıştır.

### 5.1 Birim testleri: backend (pytest, `backend/unit`)

| No | Girdi / adım | Beklenen | Sonuç |
|---|---|---|---|
| UT01 | Parolayı özetle, doğrula | Özet düz metin değil, doğrulama başarılı | Geçti |
| UT02 | Yanlış harf, eksik karakter, sonda boşluk, boş parola | Reddedilir | Geçti |
| UT03 | Aynı parolayı iki kez özetle | Özetler farklı | Geçti |
| UT04 | Token üret, çöz | Aynı e-posta | Geçti |
| UT05 | Süre vermeden token üret | Ömür 30 dakika | Geçti |
| UT06 | Süre -1 sn / 60 sn | Geçersiz / geçerli | Geçti |
| UT07 | Süre 0 | Token hemen geçersiz | **BUG-13** |
| UT08 | 5 geçersiz token sınıfı | `None` | Geçti |
| UT09 | Geçerli token | Kullanıcı döner, silinmişler sorguda elenir | Geçti |
| UT10 | Bozuk token | 401, veritabanına gidilmez | Geçti |
| UT11 | Geçerli token, kullanıcı yok | 401 | Geçti |
| UT12 | Silinmiş kullanıcı | 400 | Geçti |
| UT13 | `role_id` = 1, 2, 0, None | Yalnızca 1 geçer | Geçti |
| UT14 | 2 geçerli e-posta sınıfı | Kabul | Geçti |
| UT15 | 8 geçersiz e-posta sınıfı | Ret | Geçti |
| UT16 | E-posta, ad veya parola eksik | Ret | Geçti |
| UT17 | Adres ve telefon verilmez | Kabul | Geçti |
| UT18 | `book_id` = 5, "5", "abc", 1.5, null | İlk ikisi kabul | Geçti |
| UT19 | Bağlantı adresi: tam, portsuz, parolasız | Doğru ayrıştırılır, port 5432 | Geçti |
| UT20 | `.env.example` içindeki adres | Ayrıştırılır | **BUG-14** |
| UT21 | Biçimsiz adres | Anlaşılır hata | Geçti |
| UT22 | Sorunsuz işlem | Commit, bağlantı kapanır | Geçti |
| UT23 | İşlem sırasında hata | Rollback, bağlantı kapanır | Geçti |

### 5.2 Entegrasyon testleri (pytest + PostgreSQL, `backend/integration`)

Ön koşul: her testten önce veritabanı projenin `init.sql` dosyasıyla sıfırdan kurulur.

| No | Girdi / adım | Beklenen | Sonuç |
|---|---|---|---|
| IT01 | Başlangıç verisini say | 2 rol, 1 yönetici, 13 kategori, 40 yazar, 41 kitap | Geçti |
| IT02 | Tablo kolonlarını raporla karşılaştır | Aynı | `users`: **BUG-01**; `books`, `rents` geçti |
| IT03 | Negatif stok, negatif mevcut, mevcut > stok ekle | Veritabanı reddeder | **BUG-02** |
| IT04 | (0,0), (1,0), (1,1) stok/mevcut | Kabul | Geçti |
| IT05 | Olmayan yazarla kitap ekle | Yabancı anahtar hatası | Geçti |
| IT06 | Aynı e-postayı iki kez ekle | Benzersizlik hatası | Geçti |
| IT07 | Mevcut 0 / 1 / 2 iken `rent_book` | Ret / kabul / kabul | Geçti |
| IT08 | Olmayan kullanıcıyla `rent_book` | Hata, stok değişmez | Geçti |
| IT09 | 1 kopya, iki işlem aynı anda kiralar | 1 kiralama, mevcut 0 | **BUG-03** (2 kiralama, mevcut -1) |
| IT10 | Aynı kiralama aynı anda iki kez iade | Mevcut 1 | **BUG-04** (mevcut 2) |
| IT11-IT14 | Durum geçişleri (4.4) ve yeniden kiralama | Tabloya uygun | Geçti |
| IT15 | İade karar tablosu, 6 kural | Tabloya uygun | Geçti |
| IT16 | Kitap kirala | İade tarihi 14 gün sonra | Geçti |
| IT17 | Stoksuz kitabı kirala | 400, kayıt yok | Geçti |
| IT18 | Girişsiz kirala | 401 | Geçti |
| IT19 | Gövde boş, "abc", null | 422 | Geçti |
| IT20 | Yönetici kitabı siler, üye kiralar | 400 veya 404 | **BUG-05** (201) |
| IT21 | Olmayan kitabı kirala | 404 | **BUG-09** (400, "out of stock") |
| IT22 | Başkasının kiralaması varken kendi listem | Yalnızca kendi kayıtlarım | Geçti |
| IT23 | Yönetici tüm kiralamaları listeler | Üye, kitap, yazar, kategori bilgisi dolu | Geçti |
| IT24 | İade tarihi 1 dk önce / sonra | Gecikmiş 1 / 0 | Geçti |
| IT25 | Geçerli kayıt | 201, rol üye, parola yanıtta yok | Geçti |
| IT26 | Kayıtlı e-postayla kayıt | 400 | Geçti |
| IT27 | Kayıtta `role_id: 1` gönder | Yine üye olur | Geçti |
| IT28 | Ad veya parola boş | 422 | **BUG-07** (201) |
| IT29 | Telefon 19/20/21, ad 254/255/256 | Sınır üstü 4xx | **BUG-06** (500) |
| IT30 | Giriş karar tablosu, 2 uç nokta | Tabloya uygun | Geçti |
| IT31 | Yanlış parola ve olmayan e-posta | Aynı mesaj | Geçti |
| IT32 | Giriş alanına SQL enjeksiyonu | 401, veri değişmez | Geçti |
| IT33 | Yönetici işlemleri karar tablosu, 24 test | Tabloya uygun | Geçti |
| IT34 | Üye sayfaları girişsiz / girişli | 401 / 200 | Geçti |
| IT35 | 8 herkese açık adres | 200 | Geçti |
| IT36 | Silinmiş üyenin eski token'ı | 401 | Geçti |
| IT37 | 8 filtre sınıfı | Beklenen kitaplar | Geçti |
| IT38 | Filtresiz liste | 41 kitap | Geçti |
| IT39 | README'deki `category_id=13` | 2 şiir kitabı | **BUG-10** (41 kitap) |
| IT40 | "Orwell" ara | 1984 | **BUG-12** (sonuç yok) |
| IT41 | Kitap no 1, 41, 0, 9999, abc | 200, 200, 404, 404, 422 | Geçti |
| IT42 | 9, 10, 11 kitapla ilk 10 listeleri | 9, 10, 10 | Geçti |
| IT43 | Top 10 sırası | Çok kiralanan önce, silinmiş yok | Geçti |
| IT44 | Geçerli kitap ekle | 201, listede görünür | Geçti |
| IT45 | Olmayan yazar veya kategori | 404 | Geçti |
| IT46 | Stok "abc", "1.5"; sayfa veya ad boş | 422 | Geçti |
| IT47 | Kapak resmi yok | 422 | Geçti |
| IT48 | 11 sınır değer (4.2) | Geçersizler 4xx | **BUG-02, 06, 07** (7 değer) |
| IT49 | 5 MB PNG, 5 MB + 1 bayt PNG, HTML dosyası | Yalnızca ilki kabul | **BUG-08** |
| IT50 | Kitabı düzenle | 200 | **BUG-11** (405) |
| IT51 | Kitabı sil | Listeden düşer, kayıt işaretlenir | Geçti |
| IT52 | Olmayan kitabı sil | 404 | Geçti |
| IT53 | Kiradaki kitabı sil, sonra iade et | İade kabul | Geçti |
| IT54 | Yazar / kategori ekle | 201, listede | Geçti |
| IT55 | Aynı adı ikinci kez ekle | 400 | Geçti |
| IT56 | Ad boş veya yalnızca boşluk | 422 | **BUG-07** (201) |
| IT57 | Silme karar tablosu | Tabloya uygun | Geçti |
| IT58 | Profil iste | Rol var, parola özeti yok | Geçti |
| IT59 | Profil: adres, telefon, ikisi, hiçbiri, boş adres | Yalnızca gönderilen değişir | Geçti |
| IT60 | Profilde `role_id` ve e-posta gönder | Değişmez | Geçti |
| IT61 | Profilde telefon 20 / 21 karakter | 200 / 4xx | **BUG-06** (500) |
| IT62 | Üye hesabını siler | 204 | **BUG-01** (500) |
| IT63 | Yönetici üye siler | 204 | **BUG-01** (500) |
| IT64 | Olmayan üyeyi sil | 404 | Geçti |
| IT65 | Üye listesi | Silinmişler görünmez | Geçti |
| IT66 | Veritabanı beklenmeyen hata verir | 500, iç ayrıntı yok | **BUG-22** (traceback) |

### 5.3 Arayüz bileşen testleri (Vitest, `frontend/specs`)

| No | Girdi / adım | Beklenen | Sonuç |
|---|---|---|---|
| FT01 | Stoklu ve stoksuz kitap kartı | RENT NOW / NOT AVAILABLE | Geçti |
| FT02 | Stok 3, mevcut 0 | Kiralanabilir görünmez | **BUG-15** |
| FT03 | Dış bağlantı, yüklenmiş dosya, resimsiz | Doğru resim adresi | Geçti |
| FT04 | Boş kitap verisi | Çökmez | Geçti |
| FT05 | Girişsiz, üye, yönetici menüsü | Role uygun düğmeler | Geçti |
| FT06 | Aramada Enter | Metin iletilir | Geçti |
| FT07 | Yazar listesinde "ORW", sonra anlamsız metin | Orwell; "No authors found" | Geçti |
| FT08 | Doğru giriş | Token saklanır, pencere kapanır | Geçti |
| FT09 | Yanlış giriş | Mesaj, token yok | Geçti |
| FT10 | Başarılı kayıt | Başarı mesajı | Geçti |
| FT11 | Kayıtlı e-posta | Sunucu mesajı görünür | Geçti |
| FT12 | `a@b` ile kayıt | Form ekranda kalır | **BUG-16** |
| FT13 | Ana sayfa, tümü, kategori, yazar, `a&b` araması | Doğru istek ve başlık | Geçti |
| FT14 | Sunucu 500 | Hata mesajı | Geçti |
| FT15 | Girişsiz RENT NOW | Uyarı, istek gitmez | Geçti |
| FT16 | Son kopyayı kirala | Stok 0, OUT OF STOCK | Geçti |
| FT17 | Mevcut 0 | Düğme pasif | Geçti |
| FT18 | Sunucu reddeder | Neden görünür, stok değişmez | Geçti |
| FT19 | Aktif, gecikmiş, iade edilmiş kayıt | Ayrı bölümler, gecikmiş kırmızı | Geçti |
| FT20 | Return Book | Kitap geçmişe taşınır | Geçti |
| FT21 | Adresi değiştir, Save | Doğru istek, başarı mesajı | Geçti |
| FT22 | Adresi değiştir, Cancel | Eski adres görünür | **BUG-17** |
| FT23 | Kitap formu: 5 geçerli sınır | Kabul | Geçti |
| FT24 | Kitap formu: 8 geçersiz değer | Doğru mesaj, istek gitmez | Geçti |
| FT25 | Stok 7 | Mevcut adet de 7 gönderilir | Geçti |
| FT26 | Stok alanına `-a4b` | Yalnızca 4 | Geçti |
| FT27 | Üye yönetim panelini açar | Erişim reddi | Geçti |
| FT28 | 4 kitap, 4 kiralama | 4 kitap, 3 aktif, 1 gecikmiş | Geçti |
| FT29 | Silme onayı evet / hayır | 1 / 0 istek | Geçti |
| FT30 | Kayıtlı token, sonra Logout | Oturum açılır, sonra temizlenir | Geçti |
| FT31 | Süresi dolmuş token | Temizlenir | Geçti |
| FT32 | Adresi kaydet, sayfadan çık, geri dön | Yeni adres | **BUG-18** |
| FT33 | `/admin` adresini doğrudan aç | Panel açılır | **BUG-19** |
| FT34 | Logoya tıkla | Top 10 görünür | **BUG-20** |

### 5.4 Sistem testleri (Playwright + Chrome, `e2e/specs/system.spec.js`)

| No | Adımlar | Beklenen | Sonuç |
|---|---|---|---|
| ST01 | Ana sayfayı aç | Kitap sayısı veritabanıyla aynı, Top 10 var | Geçti |
| ST02 | Kayıt ol, giriş yap, kirala, profile git, iade et | Her adımda ekran ve veritabanı uyumlu | Geçti |
| ST03 | B sayfayı açar, A son kopyayı alır, B kiralamayı dener | B "out of stock" görür, mevcut 0 | Geçti |
| ST04 | Yönetici resimli kitap ekler, açar, siler | Resim yüklenir, silinince 404 | Geçti |
| ST05 | Üye `/admin` adresine gider | Ana sayfaya yönlenir | Geçti |
| ST06 | Yönetici `/admin` sayfasını yeniler | Panelde kalır | **BUG-19** |
| ST07 | `a@b` ile kayıt ol | Sayfa ayakta kalır | **BUG-16** |
| ST08 | Frontend imajının sağlık kontrolü | Başarılı | **BUG-21** |
| ST09 | API dokümantasyonunu aç | Uç noktalar listelenir | Geçti |
| ST10 | Sayfayı yenile, sonra çıkış yap | Oturum korunur, sonra kapanır | Geçti |

### 5.5 Kabul testleri (`e2e/specs/acceptance.spec.js`)

| No | Senaryo | Sonuç |
|---|---|---|
| KT01 | Ziyaretçi "hobbit" arar, Poetry kategorisini ve Stephen King'i seçer; **o zaman** yalnızca ilgili kitapları görür | Kabul |
| KT02 | Ziyaretçi "Orwell" arar; **o zaman** yazarın kitaplarını görür | Ret: **BUG-12** |
| KT03 | Ziyaretçi RENT NOW'a basar; **o zaman** giriş yapması istenir | Kabul |
| KT04 | Üye kitap kiralar; **o zaman** profilinde 14 gün sonraki iade tarihini görür | Kabul |
| KT05 | Üye adresini günceller ve sayfayı yeniler; **o zaman** yeni adresi görür | Kabul |
| KT06 | Bir kitabın tüm kopyaları kiradadır; **o zaman** katalog kartı onu kiralanabilir göstermez | Ret: **BUG-15** |
| KT07 | Üye hesabını siler; **o zaman** hesap kapanır | Ret: **BUG-01** |
| KT08 | Yönetici paneli açar; **o zaman** güncel sayıları, kiralamaları ve üyeleri görür | Kabul |
| KT09 | Yönetici var olan bir kitabı düzenler | Ret: **BUG-11** |

## 6. Statik test

Kod çalıştırılmadan yapılan inceleme. Dinamik testle de doğrulananlar hata listesine alındı.

| No | Yer | Bulgu | Durum |
|---|---|---|---|
| S1 | Rapor Bölüm 3-4 ve `init.sql` | `users.delete_date` ve üç CHECK kısıtı raporda var, dosyada yok | BUG-01, BUG-02 |
| S2 | Rapor Bölüm 1 | "Add, **edit**, and delete books" yazıyor, düzenleme uç noktası yok | BUG-11 |
| S3 | Rapor ve `init.sql` | Tarihler raporda `WITH TIME ZONE`, dosyada saat dilimsiz. API saat dilimi göndermediği için Türkiye'deki tarayıcı iade saatini 3 saat erken yorumluyor | Elle doğrulandı |
| S4 | README | `client/`, `schema.sql`, TypeScript ve Tailwind anlatılıyor, projede yok | Belge hatası |
| S5 | README ve `init.sql` | README "varsayılan yönetici yok" diyor, `init.sql` parola özetiyle birlikte bir yönetici ekliyor | Güvenlik |
| S6 | `database.py`, `init_db()` | Var olmayan `schema.sql` dosyasını arıyor; hiç çağrılmıyor | Ölü kod |
| S7 | `docker-compose.yml`, `main.py` | Gizli anahtar ve pgAdmin parolası dosyada açık yazılı; CORS tüm sitelere açık | Güvenlik |
| S8 | `config.py` | `MAX_UPLOAD_SIZE` tanımlı ama hiç kullanılmıyor | BUG-08 |
| S9 | `books.py:107-113` | Her listelemede SQL sorgusu loga basılıyor | Temizlik |
| S10 | `rent_book`, `BookCard.jsx` | Üye aynı kitabı iadeden önce tekrar kiralayabiliyor. Kartta "CURRENTLY RENTED" durumu var ama hiç kullanılmıyor | Gereksinim belirsiz |

Araç sonuçları:

- **ESLint:** 4 hata, 2 uyarı. Kullanılmayan `err` değişkenleri ve eksik `useEffect` bağımlılıkları.
- **pyflakes:** 17 uyarı, 16'sı kullanılmayan import.
- **Bandit:** 2 orta düzey SQL enjeksiyonu uyarısı. İkisi de yanlış alarm: değerler parametreyle geçiyor, IT32 ve IT37 de doğruluyor.

## 7. Bulunan hatalar

| No | Önem | Hata ve gözlenen sonuç | Önerilen düzeltme | Testler |
|---|---|---|---|---|
| BUG-01 | **Kritik** | Kullanıcı silme (`DELETE /users/me`, `/users/{id}`) her zaman 500 veriyor; `users.delete_date` kolonu yok | `init.sql`: `users` tablosuna `delete_date TIMESTAMP` ekle | IT02, IT62, IT63, KT07 |
| BUG-02 | Yüksek | Negatif stok ve stoktan fazla mevcut adet kaydediliyor | Rapordaki üç CHECK kısıtını `init.sql`'e ekle | IT03, IT48 |
| BUG-03 | Yüksek | Son kopya aynı anda iki kişiye kiralanıyor, mevcut adet -1 oluyor | `rent_book` içinde `SELECT ... FOR UPDATE` | IT09 |
| BUG-04 | Yüksek | Aynı kiralama eşzamanlı iki kez iade edilebiliyor, stok gereğinden fazla artıyor | `return_rental` içindeki ilk SELECT'e `FOR UPDATE` | IT10 |
| BUG-05 | Yüksek | Yöneticinin sildiği kitap API üzerinden kiralanabiliyor | `rent_book` sorgusuna `AND NOT is_deleted` | IT20 |
| BUG-16 | Yüksek | `a@b` ile kayıtta arayüzün tamamı kayboluyor. API hata olarak dizi döndürüyor, React diziyi ekrana basamıyor | `SignupModal.jsx`: `detail` dizi ise `msg` alanlarını birleştir (`AdminPanel.jsx` bunu yapıyor) | FT12, ST07 |
| BUG-22 | Yüksek | Her 500 yanıtında Python traceback'i (dosya yolları, SQL) kullanıcıya gidiyor | `config.py`: `DEBUG: bool = False` | IT66 |
| BUG-06 | Orta | Uzun telefon veya ad 500 veriyor | Şemalarda `Field(max_length=...)` | IT29, IT48, IT61 |
| BUG-07 | Orta | API boş ad ve parolayı, 0 sayfayı, geçersiz yılı kabul ediyor | Şemalarda `min_length`, `ge`, `le` | IT28, IT48, IT56 |
| BUG-08 | Orta | Kapak olarak HTML dosyası ve 5 MB üstü dosya yüklenebiliyor | `save_upload_file` içinde tür ve boyut denetimi | IT49 |
| BUG-11 | Orta | Raporda olan kitap düzenleme özelliği yok | `PUT /books/{id}` ve düzenleme formu | IT50, KT09 |
| BUG-12 | Orta | Arama kutusu "Search books, authors..." diyor ama yazar adı aranmıyor | Sorguya `OR a.name ILIKE %s` | IT40, KT02 |
| BUG-15 | Orta | Tüm kopyaları kirada olan kitap katalogda RENT NOW gösteriyor | `BookCard.jsx`: `stock` yerine `available_count` | FT02, KT06 |
| BUG-18 | Orta | Kaydedilen adres, sayfadan çıkıp dönünce eski haliyle görünüyor | Kayıttan sonra `App` içindeki `currentUser`'ı güncelle | FT32 |
| BUG-19 | Orta | Yönetici `/admin` sayfasını yenileyince ana sayfaya atılıyor | Kullanıcı bilgisi yüklenene kadar yönlendirme yapma | FT33, ST06 |
| BUG-09 | Düşük | Olmayan kitap için "Book is out of stock" dönüyor | `rent_book`: kayıt yoksa ayrı hata, API'de 404 | IT21 |
| BUG-10 | Düşük | README'deki `category_id` filtresi sessizce yok sayılıyor | README'yi `categorie_id` olarak düzelt | IT39 |
| BUG-13 | Düşük | Süresi 0 istenen token 30 dakika geçerli oluyor | `if expires_delta is not None:` | UT07 |
| BUG-14 | Düşük | `.env.example`'daki bağlantı adresi okunamıyor | `postgresql+asyncpg://` yerine `postgresql://` | UT20 |
| BUG-17 | Düşük | Profilde Cancel, yazılanı geri almıyor | Cancel'da `userInfo`'yu `currentUser`'dan yenile | FT22 |
| BUG-20 | Düşük | Logoya tıklayınca Top 10 bölümü kayboluyor | `Header.jsx`: verilen `onLogoClick`'i kullan | FT34 |
| BUG-21 | Düşük | Frontend konteyneri çalışırken "unhealthy" görünüyor (`localhost` IPv6'ya çözülüyor) | `Dockerfile`: sağlık kontrolünde `127.0.0.1` | ST08 |

**Örnek: BUG-03 nasıl oluşuyor?** Kitabın 1 kopyası var.

| Adım | İşlem A | İşlem B | Mevcut adet |
|---|---|---|---|
| 1 | Okur: 1, kiralamayı yazar, henüz onaylamaz | | 1 |
| 2 | | Okur: hâlâ 1 görür, kiralamayı yazar, A'yı bekler | 1 |
| 3 | Onaylar | | 0 |
| 4 | | Devam eder, 1 azaltır | **-1** |

Rapordaki `CHECK (available_count >= 0)` kısıtı uygulanmış olsaydı 4. adım reddedilirdi. Yani BUG-02, BUG-03'ü gizliyor.

Ekran görüntüleri: [BUG-16, kayıt sonrası boş sayfa](results/ekran-goruntuleri/BUG-16.png),
[BUG-15, kiradaki kitapta RENT NOW](results/ekran-goruntuleri/BUG-15.png),
[BUG-12, yazar araması](results/ekran-goruntuleri/BUG-12.png).

## 8. Sonuçlar

| Seviye | Test durumu | Çalıştırılan | Geçen | Hata gösteren |
|---|---|---|---|---|
| Birim, backend | 23 | 50 | 48 | 2 |
| Entegrasyon | 66 | 179 | 147 | 32 |
| Birim, arayüz bileşenleri | 34 | 54 | 48 | 6 |
| Sistem | 10 | 10 | 7 | 3 |
| Kabul | 9 | 9 | 5 | 4 |
| **Toplam** | **142** | **302** | **255** | **47** |

Ham çıktılar: [backend](results/backend.txt), [frontend](results/frontend.txt), [e2e](results/e2e.txt).

**Testlere neden güvenebiliriz?** Backend'in geçici bir kopyasında hataların bir kısmı düzeltildi ve testler yeniden
çalıştırıldı. Düzeltilen hataları gösteren 16 testin tamamı durum değiştirdi, diğer testler etkilenmedi.

**Değerlendirme**

- Kimlik doğrulama ve rol yetkilendirmesi sağlam. Bu alandaki testlerin tamamı geçti.
- Hataların ortak nedeni, kuralların tek katmanda kalması: arayüzde olan denetim API'de, raporda olan kısıt veritabanında yok.
- BUG-03 ve BUG-04 elle denemeyle neredeyse hiç görülmez. Saklı yordamı kodda okuyup yarış durumunu bilerek kurmak gerekti.

**Sınırlılıklar**

- Performans ve yük testi yapılmadı.
- Sistem testleri yalnızca Chrome'da çalıştırıldı.
- Hatalar düzeltilmedi, yalnızca raporlandı.

Testleri çalıştırma adımları: [README.md](README.md)
