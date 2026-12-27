# Wizard's Shelf Test Dokümanı

**Hazırlayan:** _(ad soyad, öğrenci no)_

## 1. Projenin tanıtımı

Test ettiğim proje, geçen sene CENG 301 dersinde yaptığım Wizard's Shelf adlı kütüphane yönetim sistemi.

- **Ziyaretçi** kitapları listeler, arar, yazara ve kategoriye göre filtreler.
- **Üye** kayıt olur, giriş yapar, 14 günlüğüne kitap kiralar, iade eder ve profilini günceller.
- **Yönetici** kitap, yazar ve kategori ekler ve siler; kiralamaları ve üyeleri görür.

Arayüz React, sunucu tarafı FastAPI (Python), veritabanı PostgreSQL. Proje Docker ile çalışıyor.

## 2. Kullandığım teknikler

### 2.1 Risk analizi: önce neyi test ettim?

| Sıra | Konu | Neden? |
|---|---|---|
| 1 | Kiralama, iade ve stok | Sistemin ana işi. Yanlış çalışırsa stok bozulur |
| 2 | Giriş ve yetkiler | Yönetici işlemleri veri siliyor, üyelerin kişisel bilgileri var |
| 3 | Geçersiz veri girişi | Kuralların çoğu yalnızca arayüzde kontrol ediliyor |
| 4 | Veritabanı şeması | SQL elle yazıldığı için kodla uyuşmayabilir |
| 5 | Arayüz, arama ve listeleme | Hata olsa da veri kaybı olmaz |

### 2.2 Hangi tekniği nerede ve neden kullandım?

| Teknik | Nerede? | Neden? |
|---|---|---|
| Denklik sınıfları | E-posta, token, arama filtreleri, form alanları | Bütün değerleri denemek mümkün değil, her gruptan bir örnek yeterli |
| Sınır değer analizi | Stok, sayfa sayısı, yayın yılı, metin uzunluğu, resim boyutu, iade tarihi | Hatalar genelde sınırlarda çıkar |
| Karar tablosu | Kitap iadesi, giriş, rol yetkileri, yazar ve kategori silme | Sonuç birden fazla koşula bağlı |
| Durum geçişi | Kiralama kaydı | Aynı işlem, kaydın durumuna göre farklı sonuç veriyor |
| Birim testi | Parola, token, veri şemaları, veritabanı bağlantısı, React bileşenleri | Tek bir parçanın doğru çalıştığını görmek için |
| Entegrasyon testi | API ile gerçek PostgreSQL | Kiralama kuralının bir kısmı veritabanındaki `rent_book` yordamında |
| Sistem testi | Sitenin tamamı, gerçek Chrome'da | Parçaların birlikte çalıştığını görmek için |
| Kabul testi | CENG 301 raporundaki özellikler | Söz verilen özelliklerin gerçekten olup olmadığını görmek için |
| Statik test | Rapor, README ve kod | Bazı hatalar kod çalıştırılmadan da bulunabiliyor |

Kullandığım araçlar: backend için pytest, arayüz için Vitest, sistem ve kabul testleri için Playwright.

### 2.3 Karar tablosu örneği: kitap iadesi (IT15)

| Koşul | K1 | K2 | K3 | K4 | K5 | K6 |
|---|---|---|---|---|---|---|
| Giriş yapılmış mı? | H | E | E | E | E | E |
| Kiralama kaydı var mı? | - | H | E | E | E | E |
| Kiralama kendisinin mi? | - | - | H | E | E | H |
| Yönetici mi? | - | - | H | - | - | E |
| Daha önce iade edilmiş mi? | - | - | - | E | H | H |
| **Beklenen sonuç** | 401 | 404 | 403 | 400 | İade edilir | İade edilir |

### 2.4 Durum geçişi örneği: kiralama kaydı (IT10-IT13, IT17)

| Şu anki durum | Olay | Yeni durum |
|---|---|---|
| Kayıt yok | Kirala, stok var | Aktif |
| Kayıt yok | Kirala, stok yok | Reddedilir |
| Aktif | 14 gün geçer | Gecikmiş |
| Aktif | İade et | İade edildi |
| Gecikmiş | İade et | İade edildi |
| İade edildi | Tekrar iade et | Reddedilir |

## 3. Testler ve sonuçları

Beklenen sonuçları CENG 301 raporundan, README'den ve arayüzdeki kurallardan çıkardım.

- **Geçti:** Sistem beklenen sonucu verdi.
- **Kaldı:** Sistem beklenen sonucu vermedi, yani test bir hata buldu. Parantezdeki numara 5. bölümdeki hata listesini gösterir.

### 3.1 Birim testleri

Her fonksiyonu tek başına test eder. Veritabanı kullanılmaz.

**Parola ve token**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| UT01 | Parola açık halde saklanmıyor mu? | Parolayı şifrele, sonra doğrula | Şifreli hali paroladan farklı, doğrulama başarılı | Geçti |
| UT02 | Yanlış parola reddediliyor mu? | Küçük harfli, eksik, sonunda boşluk olan ve boş parola | Hepsi reddedilir | Geçti |
| UT03 | Aynı parola her seferinde farklı şifreleniyor mu? | Aynı parolayı iki kez şifrele | İki sonuç farklı | Geçti |
| UT04 | Token doğru kişiyi gösteriyor mu? | E-posta ile token üret, sonra çöz | Aynı e-posta çıkar | Geçti |
| UT05 | Token'ın varsayılan süresi doğru mu? | Süre vermeden token üret | 30 dakika geçerli | Geçti |
| UT06 | Süresi dolan token reddediliyor mu? | Süre: -1 saniye ve 60 saniye | İlki geçersiz, ikincisi geçerli | Geçti |
| UT07 | Süresi 0 olan token geçersiz mi? | Süre: 0 | Geçersiz | **Kaldı:** 30 dakika geçerli oluyor (BUG-13) |
| UT08 | Sahte token reddediliyor mu? | Anlamsız, boş, başka anahtarla imzalı, kişi bilgisi olmayan ve imzasız token | Hepsi reddedilir | Geçti |

**Yetki kontrolü**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| UT09 | Geçerli token ile kullanıcı bulunuyor mu? | Geçerli token gönder | Doğru kullanıcı döner | Geçti |
| UT10 | Bozuk token baştan reddediliyor mu? | Bozuk token gönder | 401, veritabanına sorgu gitmez | Geçti |
| UT11 | Kullanıcısı olmayan token reddediliyor mu? | Token geçerli, kullanıcı kayıtlı değil | 401 | Geçti |
| UT12 | Silinmiş kullanıcı engelleniyor mu? | Silinmiş kullanıcı | 400 | Geçti |
| UT13 | Yönetici kontrolü doğru mu? | Rol: 1, 2, 0 ve boş | Yalnızca 1 (yönetici) geçer | Geçti |

**Veri şemaları**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| UT14 | Geçerli e-posta kabul ediliyor mu? | Basit bir adres ve `+` işaretli bir adres | Kabul | Geçti |
| UT15 | Geçersiz e-posta reddediliyor mu? | 8 örnek: boş, `@` yok, alan adı yok, nokta yok, boşluklu gibi | Hepsi reddedilir | Geçti |
| UT16 | Zorunlu alanlar kontrol ediliyor mu? | E-posta, ad ve parolayı sırayla çıkar | Reddedilir | Geçti |
| UT17 | Adres ve telefon isteğe bağlı mı? | İkisini de boş bırak | Kabul | Geçti |
| UT18 | Kitap numarası tam sayı mı? | 5, "5", "abc", 1.5 ve boş | İlk ikisi kabul, diğerleri ret | Geçti |

**Veritabanı bağlantısı**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| UT19 | Bağlantı adresi doğru okunuyor mu? | Tam, portsuz ve parolasız adres | Bilgiler doğru ayrılır | Geçti |
| UT20 | `.env.example` dosyasındaki adres çalışıyor mu? | Dosyadaki adresi aynen kullan | Adres okunur | **Kaldı:** adres okunamıyor (BUG-14) |
| UT21 | Bozuk adreste anlaşılır hata çıkıyor mu? | Rastgele bir metin | Bağlantı hatası mesajı | Geçti |
| UT22 | Başarılı işlem kaydediliyor mu? | Sorunsuz bir işlem yap | Kaydedilir, bağlantı kapanır | Geçti |
| UT23 | Hatalı işlem geri alınıyor mu? | İşlem sırasında hata oluştur | Geri alınır, bağlantı kapanır | Geçti |

### 3.2 Entegrasyon testleri

API ile gerçek PostgreSQL'i birlikte test eder. Her testten önce veritabanı `init.sql` ile sıfırlanır.

**Veritabanı şeması**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| IT01 | Başlangıç verileri tam mı? | Tablolardaki kayıtları say | 2 rol, 1 yönetici, 13 kategori, 40 yazar, 41 kitap | Geçti |
| IT02 | Tablolar rapordakiyle aynı mı? | `users`, `books` ve `rents` kolonlarını raporla karşılaştır | Aynı | **Kaldı:** `users` tablosunda `delete_date` yok (BUG-01). Diğer iki tablo doğru |
| IT03 | Geçersiz stok engelleniyor mu? | Negatif stok, negatif mevcut adet, stoktan fazla mevcut adet | Veritabanı reddeder | **Kaldı:** hepsi kaydediliyor (BUG-02) |
| IT04 | Sınırdaki geçerli stok kabul ediliyor mu? | Stok/mevcut: 0/0, 1/0, 1/1 | Kabul | Geçti |
| IT05 | Olmayan yazara kitap eklenebiliyor mu? | Yazar numarası 9999 | Veritabanı reddeder | Geçti |
| IT06 | Aynı e-posta iki kez kaydedilebiliyor mu? | Aynı e-postayı iki kez ekle | İkincisi reddedilir | Geçti |

**Kiralama yordamı (`rent_book`)**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| IT07 | Stok bitince kiralama duruyor mu? | Mevcut adet 0, 1 ve 2 iken kirala | 0'da ret; 1 ve 2'de kabul, stok 1 azalır | Geçti |
| IT08 | Hatalı kiralamada stok korunuyor mu? | Olmayan bir kullanıcıyla kirala | Hata verir, stok değişmez | Geçti |
| IT09 | Son kopya aynı anda iki kişiye verilir mi? | 1 kopyalı kitabı iki kullanıcıyla aynı anda kirala | Yalnızca biri kiralar, mevcut 0 olur | **Kaldı:** ikisi de kiralıyor, mevcut -1 oluyor (BUG-03) |
| IT10 | Aynı kiralama iki kez iade edilebilir mi? | Tek kiralama için aynı anda iki iade gönder | Biri kabul edilir, mevcut 1 olur | **Kaldı:** mevcut 2 oluyor (BUG-04) |

**Kiralama ve iade**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| IT11 | Normal kiralama ve iade çalışıyor mu? | Kitabı kirala, sonra iade et | Aktif, sonra iade edildi olur; stok 1 azalıp geri artar | Geçti |
| IT12 | Geciken kitap iade edilebiliyor mu? | İade tarihini düne çek, sonra iade et | Önce gecikmiş görünür, sonra iade edilir | Geçti |
| IT13 | İade edilmiş kitap tekrar iade edilebiliyor mu? | Aynı kitabı ikinci kez iade et | 400, stok değişmez | Geçti |
| IT14 | İade edilen kitap yeniden kiralanabiliyor mu? | Tek kopyayı kirala, iade et, tekrar kirala | İkinci kiralama başarılı | Geçti |
| IT15 | İade kuralları doğru mu? | 2.3'teki karar tablosunun 6 kuralını dene | Tablodaki sonuçlar | Geçti |
| IT16 | İade tarihi doğru mu? | Kitap kirala | İade tarihi 14 gün sonra | Geçti |
| IT17 | Stokta olmayan kitap kiralanabiliyor mu? | Mevcut adedi 0 olan kitabı kirala | 400, kayıt oluşmaz | Geçti |
| IT18 | Giriş yapmadan kiralanabiliyor mu? | Token göndermeden kirala | 401 | Geçti |
| IT19 | Bozuk istek reddediliyor mu? | Boş istek, "abc" ve boş kitap numarası | 422 | Geçti |
| IT20 | Silinmiş kitap kiralanabiliyor mu? | Yönetici kitabı siler, üye kiralamayı dener | Reddedilir | **Kaldı:** kiralanabiliyor (BUG-05) |
| IT21 | Olmayan kitapta doğru hata veriliyor mu? | 9999 numaralı kitabı kirala | 404 | **Kaldı:** "out of stock" diyor (BUG-09) |
| IT22 | Üye yalnızca kendi kiralamalarını mı görüyor? | İki üyeye kiralama ver, birinin listesini aç | Yalnızca kendi kaydı | Geçti |
| IT23 | Yönetici bütün kiralamaları görüyor mu? | Yönetici olarak listeyi aç | Üye, kitap, yazar ve kategori bilgisi dolu | Geçti |
| IT24 | Gecikme sınırı doğru mu? | İade tarihi 1 dakika önce ve 1 dakika sonra | İlki gecikmiş, ikincisi değil | Geçti |

**Kayıt ve giriş**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| IT25 | Kayıt çalışıyor mu? | Geçerli bilgilerle kayıt ol | 201, üye rolü verilir, parola yanıtta görünmez | Geçti |
| IT26 | Kayıtlı e-posta reddediliyor mu? | Aynı e-postayla tekrar kayıt ol | 400 | Geçti |
| IT27 | Kullanıcı kendini yönetici yapabiliyor mu? | Kayıt isteğine yönetici rolü ekle | Yine üye olarak kaydedilir | Geçti |
| IT28 | Boş ad veya parola reddediliyor mu? | API'ye boş ad, sonra boş parola gönder | 422 | **Kaldı:** kabul ediliyor (BUG-07) |
| IT29 | Uzunluk sınırları kontrol ediliyor mu? | Telefon 19, 20, 21; ad 254, 255, 256 karakter | 21 ve 256 karakter anlaşılır hatayla reddedilir | **Kaldı:** 21 ve 256'da sunucu hatası, 500 (BUG-06). Diğerleri doğru |
| IT30 | Giriş kuralları doğru mu? | Kayıtsız e-posta, yanlış parola, silinmiş hesap, doğru bilgiler | İlk üçü 401, sonuncusu giriş yapar | Geçti |
| IT31 | Hata mesajı kimin üye olduğunu belli ediyor mu? | Yanlış parola ve kayıtsız e-posta ile giriş yap | İkisinde de aynı mesaj | Geçti |
| IT32 | SQL enjeksiyonu ile giriş yapılabiliyor mu? | E-posta yerine `' OR '1'='1' --` yaz | 401 | Geçti |

**Yetkiler**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| IT33 | Yönetici işlemleri korunuyor mu? | 8 yönetici işlemini girişsiz, üye ve yönetici olarak dene | Girişsiz 401, üye 403, yönetici başarılı | Geçti |
| IT34 | Üye sayfaları giriş istiyor mu? | 4 adresi girişsiz ve girişli aç | 401 ve 200 | Geçti |
| IT35 | Herkese açık sayfalar açılıyor mu? | 8 adresi girişsiz aç | 200 | Geçti |
| IT36 | Silinen üyenin eski token'ı çalışıyor mu? | Silinmiş üyenin token'ı ile profili aç | 401 | Geçti |
| IT66 | Sunucu hatası iç bilgi sızdırıyor mu? | Veritabanında bilerek hata oluştur | 500, ayrıntı görünmez | **Kaldı:** hatanın kod ayrıntısı kullanıcıya gidiyor (BUG-22) |

**Kitaplar**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| IT37 | Arama ve filtreler doğru mu? | 8 durum: "dune", "hob", olmayan kitap, yazar, kategori, birleşik filtreler, SQL enjeksiyonu metni | Yalnızca uyan kitaplar | Geçti |
| IT38 | Filtre yokken bütün kitaplar geliyor mu? | Filtresiz listele | 41 kitap | Geçti |
| IT39 | README'deki kategori filtresi çalışıyor mu? | `category_id=13` ile listele | 2 şiir kitabı | **Kaldı:** 41 kitabın hepsi geliyor (BUG-10) |
| IT40 | Yazar adıyla arama yapılabiliyor mu? | "Orwell" ara | 1984 | **Kaldı:** sonuç çıkmıyor (BUG-12) |
| IT41 | Kitap detayı doğru mu? | Kitap no: 1, 41, 0, 9999, "abc" | 200, 200, 404, 404, 422 | Geçti |
| IT42 | İlk 10 listeleri 10 kitapla sınırlı mı? | Tabloda 9, 10 ve 11 kitap varken listele | 9, 10 ve 10 kitap | Geçti |
| IT43 | Top 10 sıralaması doğru mu? | Farklı kiralanma sayılarına sahip kitaplar ve silinmiş bir kitap ekle | Çok kiralanan önce gelir, silinmiş kitap görünmez | Geçti |
| IT44 | Kitap eklenebiliyor mu? | Geçerli bilgiler ve resimle ekle | 201, kitap listede çıkar | Geçti |
| IT45 | Olmayan yazar veya kategori reddediliyor mu? | Kayıtlı olmayan yazar, sonra kategori seç | 404 | Geçti |
| IT46 | Yanlış türde veri reddediliyor mu? | Stok "abc" ve "1.5", sayfa boş, ad boş | 422 | Geçti |
| IT47 | Kapak resmi zorunlu mu? | Resimsiz kitap ekle | 422 | Geçti |
| IT48 | Kitap bilgilerinde sınırlar kontrol ediliyor mu? | Geçerli: stok 0, sayfa 1, bu yıl+10, 255 karakter ad. Geçersiz: stok -1, mevcut > stok, sayfa 0, yıl -1, bu yıl+11, boşluktan oluşan ad, 256 karakter ad | Geçerliler kabul, geçersizler ret | **Kaldı:** geçersiz 7 değerin 6'sı kaydediliyor, 256 karakterlik ad 500 veriyor (BUG-02, 06, 07) |
| IT49 | Kapak dosyası kontrol ediliyor mu? | 5 MB resim, 5 MB + 1 bayt resim, HTML dosyası | Yalnızca ilki kabul | **Kaldı:** üçü de kabul ediliyor (BUG-08) |
| IT50 | Kitap düzenlenebiliyor mu? | Kitabı düzenleme isteği gönder | 200 | **Kaldı:** bu özellik yok, 405 (BUG-11) |
| IT51 | Kitap silinebiliyor mu? | Yönetici olarak kitabı sil | Listeden kalkar, veritabanında silindi olarak işaretlenir | Geçti |
| IT52 | Olmayan kitap silinirse ne oluyor? | Kayıtlı olmayan kitabı sil | 404 | Geçti |
| IT53 | Kiradaki kitap silinirse iade edilebiliyor mu? | Kitabı sil, sonra üye iade etsin | İade kabul edilir | Geçti |

**Yazarlar ve kategoriler**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| IT54 | Yazar ve kategori eklenebiliyor mu? | Yeni ad ekle | 201, listede görünür | Geçti |
| IT55 | Aynı ad tekrar eklenebiliyor mu? | Aynı adı ikinci kez ekle | 400 | Geçti |
| IT56 | Boş ad reddediliyor mu? | Boş ve yalnızca boşluktan oluşan ad | 422 | **Kaldı:** kabul ediliyor (BUG-07) |
| IT57 | Silme kuralları doğru mu? | Olmayan kayıt, kitabı olan kayıt, kitabı olmayan kayıt | 404, 400, silinir | Geçti |

**Kullanıcılar**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| IT58 | Profil bilgisi doğru mu? | Üye olarak profili iste | Rol bilgisi var, parola yok | Geçti |
| IT59 | Profil güncellemesi doğru mu? | Yalnız adres, yalnız telefon, ikisi, hiçbiri ve boş adres | Yalnızca gönderilen alan değişir | Geçti |
| IT60 | Profilden rol veya e-posta değiştirilebiliyor mu? | Güncelleme isteğine rol ve e-posta ekle | İkisi de değişmez | Geçti |
| IT61 | Telefon uzunluğu kontrol ediliyor mu? | 20 ve 21 karakter telefon | 20 kabul, 21 anlaşılır hatayla ret | **Kaldı:** 21 karakterde 500 (BUG-06). 20 karakter doğru |
| IT62 | Üye hesabını silebiliyor mu? | Kendi hesabını sil | 204 | **Kaldı:** 500 (BUG-01) |
| IT63 | Yönetici üye silebiliyor mu? | Yönetici olarak bir üyeyi sil | 204 | **Kaldı:** 500 (BUG-01) |
| IT64 | Olmayan üye silinirse ne oluyor? | Kayıtlı olmayan üyeyi sil | 404 | Geçti |
| IT65 | Silinmiş üyeler listede görünüyor mu? | Biri silinmiş iki üye oluştur, listeyi aç | Yalnızca silinmemiş üye | Geçti |

### 3.3 Arayüz testleri

React bileşenlerini taklit bir API ile test eder.

**Bileşenler**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| FT01 | Kitap kartı stoğa göre değişiyor mu? | Stoklu ve stoksuz kitap | RENT NOW ve NOT AVAILABLE | Geçti |
| FT02 | Hepsi kirada olan kitap doğru gösteriliyor mu? | Stok 3, mevcut 0 | RENT NOW görünmez | **Kaldı:** RENT NOW görünüyor (BUG-15) |
| FT03 | Kapak resmi doğru adresten mi geliyor? | Dış bağlantı, yüklenmiş dosya ve resimsiz kitap | Her durumda doğru adres | Geçti |
| FT04 | Boş veri gelirse kart çöküyor mu? | Kitap verisi boş | "No Book Data!" yazar | Geçti |
| FT05 | Menü role göre değişiyor mu? | Girişsiz, üye ve yönetici | Role uygun düğmeler | Geçti |
| FT06 | Arama kutusu çalışıyor mu? | "dune" yaz, Enter'a bas | Aranan metin iletilir | Geçti |
| FT07 | Yazar listesinde arama çalışıyor mu? | "ORW", sonra anlamsız bir metin yaz | George Orwell, sonra "No authors found" | Geçti |
| FT08 | Giriş formu çalışıyor mu? | Doğru bilgilerle giriş yap | Token saklanır, pencere kapanır | Geçti |
| FT09 | Hatalı girişte uyarı çıkıyor mu? | Yanlış bilgilerle giriş yap | Hata mesajı, token saklanmaz | Geçti |
| FT10 | Kayıt formu çalışıyor mu? | Geçerli bilgilerle kayıt ol | Başarı mesajı | Geçti |
| FT11 | Kayıtlı e-posta hatası gösteriliyor mu? | Kayıtlı e-postayla kayıt ol | Sunucunun mesajı görünür | Geçti |
| FT12 | Geçersiz e-postada form ayakta kalıyor mu? | `a@b` ile kayıt ol | Hata mesajı, form ekranda kalır | **Kaldı:** ekran çöküyor (BUG-16) |

**Sayfalar**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| FT13 | Seçime göre doğru kitaplar isteniyor mu? | Ana sayfa, tüm kitaplar, kategori, yazar ve `a&b` araması | Doğru istek ve doğru başlık | Geçti |
| FT14 | Sunucu hatasında mesaj çıkıyor mu? | API 500 döndürür | Hata mesajı görünür | Geçti |
| FT15 | Girişsiz kiralamada uyarı çıkıyor mu? | Giriş yapmadan RENT NOW'a bas | Uyarı çıkar, istek gitmez | Geçti |
| FT16 | Son kopya kiralanınca ekran güncelleniyor mu? | Mevcut adedi 1 olan kitabı kirala | Stok 0, düğme OUT OF STOCK olur | Geçti |
| FT17 | Stoksuz kitapta düğme kapalı mı? | Mevcut adedi 0 olan kitabı aç | Düğme pasif | Geçti |
| FT18 | Reddedilen kiralamada neden gösteriliyor mu? | Sunucu kiralamayı reddeder | Neden görünür, stok değişmez | Geçti |
| FT19 | Profilde kiralamalar doğru ayrılıyor mu? | Aktif, gecikmiş ve iade edilmiş kayıt | Ayrı bölümlerde, gecikmiş olan kırmızı | Geçti |
| FT20 | İade edilen kitap geçmişe geçiyor mu? | Return Book'a bas | Kitap geçmiş bölümüne taşınır | Geçti |
| FT21 | Profil kaydediliyor mu? | Adresi değiştir, Save'e bas | Doğru istek gider, başarı mesajı çıkar | Geçti |
| FT22 | Cancel değişikliği geri alıyor mu? | Adresi değiştir, Cancel'a bas | Eski adres görünür | **Kaldı:** yazılan metin kalıyor (BUG-17) |

**Yönetim paneli**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| FT23 | Kitap formu geçerli sınırları kabul ediyor mu? | Stok 0, sayfa 1, yıl 0, bu yıl+10, 5 MB resim | Kitap eklenir | Geçti |
| FT24 | Kitap formu geçersiz değerleri reddediyor mu? | 8 değer: boşluktan oluşan ad, boş stok, sayfa 0, boş yıl, bu yıl+11, resim yok, PDF, 5 MB + 1 bayt | Doğru mesaj çıkar, istek gitmez | Geçti |
| FT25 | Yeni kitapta mevcut adet stoğa eşit mi? | Stok 7 gir | Mevcut adet de 7 | Geçti |
| FT26 | Stok alanına harf yazılabiliyor mu? | `-a4b` yaz | Alanda yalnızca 4 kalır | Geçti |
| FT27 | Üye yönetim panelini görebiliyor mu? | Üye olarak paneli aç | "Access denied" yazar | Geçti |
| FT28 | Panel istatistikleri doğru mu? | 4 kitap ve 4 kiralama ver | 4 kitap, 3 aktif, 1 gecikmiş | Geçti |
| FT29 | Silmeden önce onay isteniyor mu? | Onayda önce evet, sonra hayır de | Evet'te silinir, hayır'da istek gitmez | Geçti |

**Sayfalar arası geçiş**

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| FT30 | Kayıtlı oturum açılıyor mu? | Kayıtlı token ile siteyi aç, sonra Logout'a bas | Oturum açılır, sonra kapanır | Geçti |
| FT31 | Süresi dolmuş oturum temizleniyor mu? | Süresi dolmuş token ile siteyi aç | Token silinir, Sign In görünür | Geçti |
| FT32 | Kaydedilen adres profilde kalıyor mu? | Adresi kaydet, ana sayfaya git, profile dön | Yeni adres | **Kaldı:** eski adres görünüyor (BUG-18) |
| FT33 | Yönetici `/admin` adresini doğrudan açabiliyor mu? | Yönetici olarak adresi aç | Panel açılır | **Kaldı:** ana sayfaya atıyor (BUG-19) |
| FT34 | Logo ana sayfayı açıyor mu? | Logoya tıkla | Top 10 görünür | **Kaldı:** Top 10 kayboluyor (BUG-20) |

### 3.4 Sistem testleri

Sitenin tamamını gerçek Chrome'da, bir kullanıcı gibi gezerek test eder.

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| ST01 | Katalog eksiksiz mi? | Ana sayfayı aç | Kitap sayısı veritabanıyla aynı, Top 10 görünür | Geçti |
| ST02 | Baştan sona kiralama çalışıyor mu? | Kayıt ol, giriş yap, kirala, profile git, iade et | Her adım başarılı, stok doğru | Geçti |
| ST03 | Son kopyayı başkası alırsa ne oluyor? | B kitabı açar, A son kopyayı kiralar, sonra B kiralamayı dener | B "out of stock" görür | Geçti |
| ST04 | Yönetici kitap ekleyip silebiliyor mu? | Resimli kitap ekle, aç, sil | Resim görünür, silinen kitap 404 verir | Geçti |
| ST05 | Üye yönetim paneline girebiliyor mu? | Üye olarak `/admin` adresini aç | Ana sayfaya yönlenir | Geçti |
| ST06 | Yönetici sayfayı yenileyince panelde kalıyor mu? | `/admin` sayfasını yenile | Panelde kalır | **Kaldı:** ana sayfaya atıyor (BUG-19) |
| ST07 | Geçersiz e-posta gerçek tarayıcıda ne yapıyor? | `a@b` ile kayıt ol | Hata mesajı çıkar | **Kaldı:** sayfa tamamen boşalıyor (BUG-16) |
| ST08 | Frontend konteynerinin sağlık kontrolü çalışıyor mu? | Dockerfile'daki kontrol komutunu çalıştır | Başarılı | **Kaldı:** site açık olduğu halde başarısız (BUG-21) |
| ST09 | API dokümantasyonu açılıyor mu? | Dokümantasyon sayfasını aç | API adresleri listelenir | Geçti |
| ST10 | Oturum doğru korunuyor mu? | Sayfayı yenile, sonra çıkış yap | Yenilemede açık kalır, çıkışta kapanır | Geçti |

### 3.5 Kabul testleri

CENG 301 raporunda yazan özelliklerin gerçekten olup olmadığını kullanıcı gözüyle test eder.

| No | Amaç | Girdi ve adımlar | Beklenen | Sonuç |
|---|---|---|---|---|
| KT01 | Ziyaretçi kitap arayıp filtreleyebiliyor mu? | "hobbit" ara, Poetry kategorisini seç, Stephen King'i seç | Yalnızca ilgili kitaplar | Geçti |
| KT02 | Ziyaretçi yazar adıyla arayabiliyor mu? | "Orwell" ara | Yazarın kitapları | **Kaldı:** sonuç yok (BUG-12) |
| KT03 | Ziyaretçi giriş yapmadan kiralayabiliyor mu? | RENT NOW'a bas | Giriş yapması istenir | Geçti |
| KT04 | Üye kiraladığı kitabı profilinde görüyor mu? | Kitap kirala, profili aç | 14 gün sonraki iade tarihi görünür | Geçti |
| KT05 | Üye adresini güncelleyebiliyor mu? | Adresi kaydet, sayfayı yenile | Yeni adres görünür | Geçti |
| KT06 | Tükenen kitap katalogda belli oluyor mu? | Tek kopyayı kirala, kataloğa bak | RENT NOW görünmez | **Kaldı:** RENT NOW görünüyor (BUG-15) |
| KT07 | Üye hesabını silebiliyor mu? | Hesap silme isteği gönder | Hesap kapanır | **Kaldı:** 500 (BUG-01) |
| KT08 | Yönetici güncel bilgileri görüyor mu? | Paneli aç | Sayılar, kiralamalar ve üyeler güncel | Geçti |
| KT09 | Yönetici kitap düzenleyebiliyor mu? | Panelde bir kitabı düzenlemeyi dene | Düzenleme yapılır | **Kaldı:** düzenleme düğmesi yok (BUG-11) |

### 3.6 Statik test

Kodu çalıştırmadan rapor, README ve kod karşılaştırıldı.

| İncelenen | Bulgu |
|---|---|
| Rapor ve `init.sql` | `users.delete_date` kolonu ve stokla ilgili üç kısıt raporda var, dosyada yok (BUG-01, BUG-02) |
| Rapor ve API | Raporda kitap düzenleme var, API'de yok (BUG-11) |
| README ve proje | README'de projede olmayan klasör ve teknolojiler anlatılıyor (`client/`, TypeScript, Tailwind) |
| `docker-compose.yml` | Gizli anahtar ve pgAdmin parolası dosyada açık yazıyor |
| `config.py` | Dosya boyutu sınırı tanımlı ama hiç kullanılmıyor (BUG-08) |

Araçla kontrol: ESLint 4 hata ve 2 uyarı, pyflakes 17 uyarı verdi. Çoğu kullanılmayan değişken ve import.
Bandit 2 SQL enjeksiyonu uyarısı verdi; IT32 ve IT37 bu noktalarda açık olmadığını gösterdi.

## 4. Sonuç tablosu

| Test türü | Test sayısı | Geçti | Kaldı |
|---|---|---|---|
| Birim | 23 | 21 | 2 |
| Entegrasyon | 66 | 48 | 18 |
| Arayüz | 34 | 28 | 6 |
| Sistem | 10 | 7 | 3 |
| Kabul | 9 | 5 | 4 |
| **Toplam** | **142** | **109** | **33** |

Bazı testler birden fazla değerle çalışıyor. Bu yüzden program çıktılarında toplam 302 çalıştırma görünür: 255'i geçti, 47'si kaldı.
Çıktılar: [backend](results/backend.txt), [arayüz](results/frontend.txt), [sistem ve kabul](results/e2e.txt).
Çıktılarda "xfailed", "expected fail" veya ✘ olarak görünen testler bu tablodaki "Kaldı" sonuçlarıdır.

## 5. Bulduğum hatalar

Toplam 22 hata: 1 kritik, 6 yüksek, 8 orta, 7 düşük. Hatalar henüz düzeltilmedi.

| No | Önem | Hata | Bulan testler |
|---|---|---|---|
| BUG-01 | Kritik | Kullanıcı silme hiç çalışmıyor, çünkü `users` tablosunda `delete_date` kolonu yok | IT02, IT62, IT63, KT07 |
| BUG-02 | Yüksek | Negatif stok ve stoktan fazla mevcut adet kaydedilebiliyor | IT03, IT48 |
| BUG-03 | Yüksek | Son kopya aynı anda iki kişiye kiralanabiliyor, stok -1 oluyor | IT09 |
| BUG-04 | Yüksek | Aynı kiralama aynı anda iki kez iade edilebiliyor, stok fazla artıyor | IT10 |
| BUG-05 | Yüksek | Silinmiş kitap kiralanabiliyor | IT20 |
| BUG-16 | Yüksek | `a@b` gibi bir e-postayla kayıt olunca sayfa tamamen boşalıyor | FT12, ST07 |
| BUG-22 | Yüksek | Sunucu hatalarında kodun iç ayrıntıları kullanıcıya gösteriliyor | IT66 |
| BUG-06 | Orta | Çok uzun ad veya telefon girilince sunucu 500 veriyor | IT29, IT48, IT61 |
| BUG-07 | Orta | API boş ad ve parolayı, 0 sayfayı ve geçersiz yılı kabul ediyor | IT28, IT48, IT56 |
| BUG-08 | Orta | Kapak resmi yerine HTML dosyası veya 5 MB'tan büyük dosya yüklenebiliyor | IT49 |
| BUG-11 | Orta | Raporda yazan kitap düzenleme özelliği yok | IT50, KT09 |
| BUG-12 | Orta | Yazar adıyla arama çalışmıyor | IT40, KT02 |
| BUG-15 | Orta | Bütün kopyaları kirada olan kitap katalogda RENT NOW gösteriyor | FT02, KT06 |
| BUG-18 | Orta | Kaydedilen adres, profile geri dönünce eski haliyle görünüyor | FT32 |
| BUG-19 | Orta | Yönetici `/admin` sayfasını yenileyince ana sayfaya atılıyor | FT33, ST06 |
| BUG-09 | Düşük | Olmayan kitap için "stokta yok" mesajı veriliyor | IT21 |
| BUG-10 | Düşük | README'de yazan `category_id` filtresi çalışmıyor | IT39 |
| BUG-13 | Düşük | Süresi 0 olan token 30 dakika geçerli oluyor | UT07 |
| BUG-14 | Düşük | `.env.example` dosyasındaki veritabanı adresi çalışmıyor | UT20 |
| BUG-17 | Düşük | Profilde Cancel'a basınca yazılanlar geri alınmıyor | FT22 |
| BUG-20 | Düşük | Logoya tıklayınca Top 10 bölümü kayboluyor | FT34 |
| BUG-21 | Düşük | Frontend konteyneri çalıştığı halde "unhealthy" görünüyor | ST08 |

BUG-15'in ekran görüntüsü. Kitabın tek kopyası kirada, ama kartta hâlâ RENT NOW yazıyor:

![BUG-15 ekran görüntüsü](results/ekran-goruntuleri/BUG-15.png)

## 6. Değerlendirme

- Giriş ve rol yetkisi testlerinin (IT30-IT36) hepsi geçti. Yetkisi olmayan biri yönetici işlemlerini yapamıyor.
- Normal kiralama ve iade doğru çalışıyor. Sorun, iki işlem aynı anda geldiğinde çıkıyor (BUG-03, BUG-04).
- Birçok kural yalnızca arayüzde kontrol ediliyor. API'ye doğrudan istek gönderilince geçersiz veriler kaydedilebiliyor.
- İlk düzeltilmesi gereken hata BUG-01, çünkü kullanıcı silme özelliği hiç çalışmıyor.
- Performans testi yapılmadı, sistem testleri yalnızca Chrome'da çalıştırıldı.
