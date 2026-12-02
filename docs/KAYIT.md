# Dolap – Kayıt Defteri

Karar günlüğü, olaylar, değişiklik günlüğü, dış bağımlılıklar ve açık sorular.
Yeni kayıtlar **en üste değil ilgili bölümün sonuna** eklenir. Sır (anahtar, parola) **asla** yazılmaz.

## Kararlar
| # | Tarih | Karar | Gerekçe |
|---|---|---|---|
| K1 | 2026-11-29 | Platform: yerel mobil uygulama (Expo / React Native, TypeScript, Expo Router) | Ata seçti. Kamera, bildirim ve mağaza dağıtımı için. |
| K2 | 2026-11-29 | Arka uç: Supabase (şimdilik kullanılmıyor) | Ata seçti. Hesap, veritabanı, fotoğraf depolama. |
| K3 | 2026-11-29 | Önce yerel (SQLite), sunucu sonra | Ata: "şu an yerel yap, db'yi sunucuya sonra aktarırız". Supabase şeması yerel şemayla aynı alanları taşır. |
| K4 | 2026-11-29 | Hedef proje: `olgu2` (adı sonra değiştirilecek) — **askıda** | `olgu2` pasif; ücretsiz planda 2 aktif proje sınırı (OlguDB, Olgu Temizlik aktif) yüzünden geri yüklenemedi. Başka projeleri duraklatmak onay istiyor. Karar Ata'da. |
| K5 | 2026-11-29 | Kombin motoru kural tabanlı ve saf TypeScript; yapay zekâ yalnızca fotoğraf tanımada | Hızlı, çevrimdışı, test edilebilir, maliyetsiz. |
| K6 | 2026-11-29 | Eksik analizi yalnızca çekirdek kombinleri (üst+alt/elbise + ayakkabı) sayar | Sayıyı şişirmemek; "N kombin daha" anlaşılır kalsın. Aşama 3'te yeniden değerlendirilecek. |
| K7 | 2026-11-29 | Hava durumu: Open-Meteo (anahtarsız) | Ücretsiz, anahtar gerektirmez. Konum yalnızca koordinat olarak gider. |
| K8 | 2026-11-29 | Bildirimler yerel planlama ile (sunucu push yok) | Arka uç olmadan çalışsın. Sınır: uygulama açılınca planlanır (R5). |
| K9 | 2026-11-29 | Paket sürümleri `node_modules/expo/bundledNativeModules.json` dosyasından alındı | `expo install` `api.expo.dev`'e ihtiyaç duyuyor, bulut ortamında engelli. Ağ ayarı genişletilmedi. |
| K10 | 2026-12-02 | Sorumluluk Claude'da; durum/plan/kayıt bu klasörde tutulur | Ata'nın talimatı. |
| K11 | 2026-12-02 | **Ücretli API yok.** Fotoğraf tanıma tamamen cihazda, ücretsiz yöntemlerle. Claude-tabanlı `analyze-garment` fonksiyonu depoda KULLANILMADAN kalır, en sonda kaldırılır | Ata: "api ile çok fazla maliyet çıkar, api ile yaptıramayız"; "şu anlık proje dosyasında tut, en son kaldırırız". Sonuç: A5 (fotoğraf Claude'a gider mi) kapandı: fotoğraf cihazdan çıkmaz. |
| K12 | 2026-12-02 | **OlguDB ve Olgu Temizlik projelerine asla dokunulmaz** (ne fonksiyon, ne tablo, ne gizli anahtar) | Ata'nın açık yasağı. |
| K13 | 2026-12-02 | Kıyafet "modellemesi": ayrıntı kartı (kalıp/boy/kol/kumaş) + manken görünümü yapıldı; sanal deneme ertelendi | Ata üçünü de istedi; sanal deneme ücretsiz/cihaz içi gerçekçi çözüm olmadığı için K11 ile çelişir. |
| K15 | 2026-12-02 | **Fotoğraftan nesne üretimi sıfırdan yapılır: A fotoğrafından tek piksel bile kullanılmaz.** Fotoğraftan yalnızca ölçüler (silüet profili, renk, desen türü/sıklığı, kırışıklık) alınır ve saklanır (`items.art`, birkaç yüz bayt); yeni nesne bu sayılardan vektör olarak çizilir | Ata'nın açık talimatı ("a nesnesinden herhangi bir pixeli bile kullanmayacağız, sıfırdan"). Arka planı silip kesmek (cutout) bu yüzden reddedildi. |
| K16 | 2026-12-02 | Görsel hedef 2D / **2,5D**; gerçek 3D şimdilik yapılmaz, Aşama 2c'de araştırılır | Ata "3D ya da 2,5D" dedi; tek fotoğraftan gerçek 3D ücretsiz ve cihaz içi mümkün değil (K11). |
| K14 | 2026-12-02 | Kırışıklık tek renkli parçada, parlaklık dalgalanmasının enerjisiyle tahmin edilir; güven ≤ 0.5, düşük güvende zorla değiştirme yok | Işık/gölge yanıltabilir; yanlış alarmı sınırlamak için. |

## Olaylar ve dersler
| Tarih | Olay | Sonuç / ders |
|---|---|---|
| 2026-11-29 | Şablon kopyalanırken deponun `.git` klasörü şablonunkiyle ezildi | `origin` ve dal adı elle geri kuruldu; depoda commit olmadığı için veri kaybı yok. Şablonun "Initial commit"i geçmişte kaldı. Ders: hedef dizinde `.git` varken `cp -r` kullanma. |
| 2026-11-29 | Şablon `LICENSE` dosyası yanlışlıkla silindi | `git checkout` ile geri alındı. |
| 2026-11-29 | `supabase/` (Deno) dosyası eklenince `tsc` bozuldu; "temiz" denmişti | 2026-12-02'de `supabase` denetimden çıkarıldı (`4032df8`). Ders: dosya ekledikten sonra denetimi yeniden çalıştır. |
| 2026-11-29 | `olgu2` geri yükleme reddedildi (ücretsiz proje sınırı) | Bkz. K4. Başka projeler duraklatılmadı. |
| 2026-12-02 | Sentetik testte çok kırışık tek renkli parça "desenli" sanıldı ve kırışıklık ölçülmedi | Desen kararına ton (hue) şartı eklendi; regresyon testi yazıldı. |
| 2026-12-02 | Beyaz çizgili parça beyaz zeminde "düz" çıktı (çizgiler arka plan sayıldı) | İnce boşlukları parçaya katan kapama adımı eklendi; test yazıldı. |
| 2026-12-02 | **İsteği iki kez yanlış anladım:** önce "fotoğrafı sakla/göster", sonra "arka planı kes (cutout)" yöntemine yöneldim. Ata'nın istediği, fotoğrafa bakıp sıfırdan yeni nesne üretmekti (piksel kullanmadan) | Cutout kodu yazıldı ama hiç birleştirilmedi; `fast-png`/`pako` eklenip kaldırıldı. Ders: belirsiz görsel isteklerde yöntemi (piksel kullanımı dahil) baştan netleştir; "sıfırdan" = piksel yok. |
| 2026-12-02 | Web sürümü `expo-sqlite` wasm dosyası yüzünden derlenmedi | Web hedef değil; mankeni görmek için geçici bir giriş noktası kullanılıp silindi. `react-native-web`, `react-dom`, `@expo/metro-runtime` yalnızca `node_modules`'te (kayıtlı bağımlılık değil). |

## Değişiklik günlüğü
- **2026-12-02** — Fotoğraftan **sıfırdan 2,5D nesne üretimi**: silüet ölçümü, geometri üretici (şablon + ölçü), desen/kıvrım/doku/gölge çizimi (`react-native-svg`), DB v3 (`art`), formda canlı önizleme, dolap/kombin/mankende kullanım; testler 37→59.
- **2026-12-02** `034328d` — Segmentasyon ayrı fonksiyona çıkarıldı.
- **2026-12-02** — Fotoğraftan renk/desen/kırışıklık tahmini (cihazda), ayrıntılı kıyafet kartı + DB v2, kalıp/kumaş kuralları, manken görünümü; testler 18→37. (commit: bkz. `git log`)
- **2026-12-02** `3b0fd6f` — `docs/` klasörü ve proje kaydı kuralı.
- **2026-12-02** `4032df8` — `tsconfig`: `supabase/` tip denetiminden çıkarıldı. `docs/` klasörü eklendi (DURUM, PLAN, KAYIT).
- **2026-11-29** `00b0cc3` — İlk sürüm: tüm ekranlar, kombin motoru + testler, yerel veritabanı, hava/bildirim servisleri, Supabase şeması ve Edge Function taslağı.
- **2026-11-29** `5eca191` — Expo şablonunun ilk commit'i.

## Ortam notları
- Geliştirme claude.ai bulut oturumunda: telefon/emülatör yok, `api.expo.dev`, `exp.host`, `reactnative.directory` engelli (npm kayıt defteri açık).
- Çalışma dalı: `claude/modest-hopper-r652pl`. PR açılmadı (istenmedi).
- Bulut ortamı: "Default" (kişisel, kısıtlı ağ, değişken/gizli anahtar/kurulum betiği yok). Depoya özel ayarlar Default'a yazılmayacak; gerekirse ayrı kişisel ortam önerilecek.
- Önemli sürümler: expo ~58.1, react-native 0.88.1, react 19.3, expo-router ~58.0.33, expo-sqlite ~58.0.18, vitest 5.x. Bağımlılıklar `--legacy-peer-deps` ile kuruldu (vitest/vite eş bağımlılık uyuşmazlığı).
- Uygulama kimliği (geçici): `app.dolap.wardrobe` (iOS/Android). **Yayından önce karar verilmeli.**

## Dış bağımlılıklar ve gereken hesaplar
| Ne | Neden | Durum |
|---|---|---|
| Supabase projesi | Hesap, senkron, fotoğraf | Beklemede (K4) |
| Anthropic API anahtarı | — | **Gerekli değil** (K11) |
| Expo hesabı (EAS) | Geliştirme/üretim derlemesi | Gerekli değil, R1 olursa |
| Apple Developer, Google Play hesabı | Mağaza yayını (ücretli) | Aşama 5 |

## Açık sorular (Ata)
- **A1** Supabase: hangi proje, hangi plan? (K4)
- **A2** Hedef kitle yalnızca Türkçe mi, ileride çok dilli mi?
- **A3** Marka: uygulama adı "Dolap" kesin mi (Türkiye'de aynı adla bilinen bir alışveriş uygulaması olabilir, yayın öncesi ad ve marka kontrolü gerekir), renk/ikon yönü?
- **A4** Aşama 3'te hangi özellikler öncelikli?
- **A7** Üretilen 2,5D nesnelerin görünümü beğeniliyor mu (renk, gölge, şekil)? Telefonda gerçek fotoğrafla denendiğinde Ata'nın geri bildirimi Aşama 2c'nin yönünü belirler.
- ~~A5~~ Kapandı (K11): tanıma cihazda; fotoğraf cihazdan çıkmıyor. Bulut yedekte fotoğrafların yüklenip yüklenmeyeceği Aşama 4'te yeniden sorulacak.
- **A6** Sanal deneme (K13) için ücretli bir görüntü üretim servisi hiç düşünülmüyor mu, yoksa ileride küçük bir bütçe ayrılabilir mi?
