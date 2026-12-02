# Dolap – Durum Raporu

_Son güncelleme: 2026-12-02 (fotoğraftan tanıma + ayrıntı kartı + manken). Sorumlu: Claude (bu oturum). Ürün sahibi: Ata._
Bu dosya projenin **bugünkü gerçek durumunu** tutar. Her iş sonrası güncellenir (kural: `AGENTS.md`).

## Özet
Çalışan bir ilk sürüm var: veriler telefonda (SQLite), tüm ekranlar yazıldı, kombin motoru ve fotoğraf analizi testli.
Fotoğraftan **renk, desen ve kırışıklık** artık cihazda, ücretsiz ve internetsiz tahmin ediliyor; parça türü hâlâ elle seçiliyor.
**Gerçek bir cihazda ve gerçek fotoğraflarla hiç denenmedi.** Bu yüzden "bitti" değil, "ilk sürüm, doğrulama bekliyor".

## Doğrulama durumu
| Denetim | Son çalıştırma | Sonuç |
|---|---|---|
| Birim testleri (`npm test`) | 2026-12-02 | 37/37 geçti (kombin motoru 21, görüntü analizi 14, JPEG çözme hattı 2) |
| Tip denetimi (`npm run typecheck`) | 2026-12-02 | Hatasız |
| Android paketleme (`expo export`) | 2026-12-02 | Başarılı |
| Temiz kopyada düz `npm install` | 2026-12-02 | Başarılı (README'deki ilk adım çalışıyor) |
| Manken çiziminin görsel kontrolü | 2026-12-02 | Chromium'da (web sürümü) 4 kombinle bakıldı; telefonda bakılmadı |
| Lint (`npx expo lint`) | **hiç** | Yapılandırma kurulmadı |
| `npx expo-doctor` | **hiç** | `api.expo.dev` bu oturumda engelli |
| Gerçek cihaz (kamera, konum, bildirim, ekranlar) | **hiç** | Telefon yok |
| iOS paketleme | **hiç** | |
| Form/ekranların görsel kontrolü (ItemForm, Bakım vb.), karanlık mod, ekran okuyucu | **hiç** | Yalnızca tip denetimi ve paketleme |
| Veritabanı migrasyonu v1→v2 | **hiç** | Gerçek SQLite'ta denenmedi (test yok) |
| Fotoğraf analizi gerçek fotoğraflarla | **hiç** | Yalnızca sentetik görüntülerle test edildi |
| `npm audit` | 2026-12-02 | 3 orta düzey uyarı: `minimatch` (Expo'nun derleme araçları üzerinden). Uygulamaya girmiyor; `--force` Expo'yu eski sürüme çeker, uygulanmadı |
| Supabase güvenlik/performans denetimi | uygulanamaz | Şema henüz hiçbir projede yok |

## Tamamlananlar
- **Dolabım:** parça ekle/düzenle/sil, kamera ya da galeri, fotoğrafı 1024px'e küçültüp kalıcı klasöre kaydetme, arama, kategori ve durum süzgeci, favori.
- **Bakım:** temiz / ütülü / ütü bekliyor / kirli; toplu işlem; giyim sayacıyla otomatik kirlenme (üst-elbise 1, alt 3, dış giyim 8; ayakkabı-çanta-aksesuar hiç).
- **Bugün:** konum + Open-Meteo hava durumu (1 saat önbellek, çevrimdışı eski veri), hava uyarıları, 3 kombin önerisi, tarz süzgeci, yarın önizlemesi.
- **Kombinler:** tarz ve hava süzgeci, "daha fazla göster", kaydet/sil, "giydim".
- **Eksikler:** "Bunu alırsan N kombin daha" (36 parçalık katalog), dolap notları.
- **Bildirim:** sabah bildirimi (saat seçilir), önümüzdeki 4 günün tahminiyle planlanır.
- **Fotoğraftan otomatik tanıma (cihazda, ücretsiz):** fotoğraf seçilince renk (21 renk), desen (düz/çizgili/kareli/desenli) ve kırışıklık düzeyi tahmin edilir. Güven yeterliyse form otomatik dolar, belirgin kırışıklıkta durum "Ütü bekliyor" olur; her şey düzeltilebilir; "Fotoğrafı yeniden analiz et" düğmesi var. Düz arka planda, beyaz dengesi, ince boşlukları kapatma, gölgeyle desen karışmasını önleme dahil. (`src/domain/vision.ts`, `src/services/analyze.ts`)
- **Ayrıntılı kıyafet kartı:** kalıp (dar/normal/bol), boy, kol, kumaş (isteğe bağlı). Kombin motoru bunları kullanır: bol+bol ve uzun+uzun puan kırar, bol+dar denge kurar; sıcakta yün/triko ve soğukta keten cezalandırılır.
- **Manken görünümü:** kombinler silüet üzerinde gösterilir; kol ve boy bilgisine göre çizilir, etek tek blok çizilir (adında "etek" geçiyorsa).
- **Kombin motoru** (`src/domain`): renk uyumu, desen cezası, tarz farkı, mevsim ortaklığı, kalınlık–sıcaklık eşleşmesi, yağmur/rüzgâr cezaları, çeşitlilik. Saf TypeScript, testli.
- **Yerel veritabanı** ve **Supabase şeması taslağı** (RLS ve fotoğraf kovası politikalarıyla; uygulanmadı).
- Claude ile tanıma için **Edge Function taslağı** (`supabase/functions/analyze-garment`): **KULLANILMIYOR** (ücretli API kararı, bkz. KAYIT K11); en sonda kaldırılacak.

## Yapılmadı / eksik
- Hesap girişi, bulut yedek, cihazlar arası senkron.
- **Parça türünün** (üst/alt/elbise/ayakkabı…) otomatik tanınması: ücretsiz cihaz içi çözüm için bir geliştirme derlemesi ve cihaz testi gerekir (bkz. PLAN, Aşama 2b). Şu an tek dokunuşla elle seçiliyor.
- **Sanal deneme** (kendi fotoğrafında giyme): yapılmadı; gerçekçi sonuç için ücretli/ağır bir görüntü üretim servisi gerekir (K11 ile çelişir). Mevcut manken yalnızca şematik gösterimdir.
- Gerçek uygulama ikonu, açılış ekranı, marka (şablon varsayılanları duruyor).
- Mağaza yayını (Apple/Google hesapları, gizlilik politikası, mağaza görselleri).
- CI (otomatik test), lint, ekran/veritabanı testleri.
- Giyim geçmişi ve istatistik ekranı, yedek alma/geri yükleme, çoklu dil.

## Bilinen sorunlar ve riskler
| # | Konu | Etki | Not |
|---|---|---|---|
| R1 | Expo SDK 58 çok yeni; mağazadaki Expo Go bunu desteklemeyebilir | Uygulama Expo Go'da açılmayabilir | Gerekirse EAS geliştirme derlemesi (bkz. PLAN, Aşama 1) |
| R2 | Kombin kuralları ve eşikleri gerçek dolapla denenmedi | Öneriler fazla katı ya da gevşek olabilir | `MIN_SCORE`, renk/tarz/kalınlık ağırlıkları `src/domain/outfits.ts` |
| R3 | Fotoğraf ekleyip kaydetmeden çıkılırsa dosya artığı kalıyor | Küçük depolama sızıntısı | `ItemForm`/`new.tsx` temizliği |
| R4 | Bakım ekranında "Hepsi: Yıkandı" tek dokunuşla tüm kirlileri temize çeker | Yanlışlıkla toplu işlem | Onay penceresi eklenmeli |
| R5 | Bildirimler yalnızca uygulama açılınca planlanıyor | Günlerce açılmazsa eski tahmin kalır | Arka plan görevi gerekir |
| R6 | Eksik analizi yalnızca "üst+alt/elbise + ayakkabı" çekirdek kombinleri sayar | Dış giyim/çanta eklemek sayıyı artırmaz | Tasarım kararı (bkz. KAYIT, K6) |
| R7 | Kullanılmayan bağımlılıklar kurulu (reanimated, worklets, haptics vb.) | Gereksiz boyut | Bazıları expo-router eş bağımlılığı olabilir; kontrol edip temizle |
| R8 | Veri yalnızca telefonda | Uygulama silinirse/telefon kaybolursa her şey gider | Aşama 4 |
| R9 | Konum izni verilmezse İstanbul gösteriliyor | Yanlış şehir | Şehir seçme ekranı eklenmeli |
| R10 | Renk/desen/kırışıklık tahmini yalnızca sentetik görüntülerle ayarlandı; eşikler (`vision.ts`) gerçek fotoğrafla kalibre edilmedi | Yanlış renk (örn. gölgede beyaz→gri), yanlış kırışıklık | Güven düşükse alan doldurulmaz, kırışıklık güveni bilerek ≤ 0.5; Aşama 1'de gerçek fotoğrafla ölçülecek |
| R11 | Çok kırışık/gölgeli veya desenli parçada kırışıklık ölçülemez; kırışıklık ışıktan etkilenir | "Ütü bekliyor" önerisi yanlış olabilir | Kullanıcı düzeltir; durum yalnızca belirgin kırışıklıkta otomatik değişir |
| R12 | Çiçekli desen ayrı tanınmıyor (genel "desenli" döner) | Desen etiketi kaba | Aşama 2'de değerlendirilecek |
| R13 | Etek ayrı bir tür değil; mankende adından ("etek") anlaşılıyor | Adı "etek" olmayan etek pantolon gibi çizilir | Alt giyim için "etek/pantolon/şort" alt türü eklenebilir |
| R14 | DB migrasyonu v1→v2 gerçek cihazda denenmedi | Eski kurulumda hata riski | Aşama 0'daki DB testi + cihaz denemesi |

## Çalıştırma
`README.md` içinde. Kısaca: `npm install` → `npx expo start` → Expo Go ile QR.
