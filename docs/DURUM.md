# Dolap – Durum Raporu

_Son güncelleme: 2026-12-02. Sorumlu: Claude (bu oturum). Ürün sahibi: Ata._
Bu dosya projenin **bugünkü gerçek durumunu** tutar. Her iş sonrası güncellenir (kural: `AGENTS.md`).

## Özet
Çalışan bir ilk sürüm var: veriler telefonda (SQLite), tüm ekranlar yazıldı, kombin motoru testli.
**Ama gerçek bir cihazda hiç çalıştırılmadı.** Bu yüzden "bitti" değil, "ilk sürüm, doğrulama bekliyor".

## Doğrulama durumu
| Denetim | Son çalıştırma | Sonuç |
|---|---|---|
| Birim testleri (`npm test`) | 2026-12-02 | 18/18 geçti |
| Tip denetimi (`npm run typecheck`) | 2026-12-02 | Hatasız |
| Android paketleme (`expo export`) | 2026-11-29 | Başarılı |
| Lint (`npx expo lint`) | **hiç** | Yapılandırma kurulmadı |
| `npx expo-doctor` | **hiç** | `api.expo.dev` bu oturumda engelli |
| Gerçek cihaz (kamera, konum, bildirim, ekranlar) | **hiç** | Telefon yok |
| iOS paketleme | **hiç** | |
| Karanlık mod / ekran okuyucu görsel kontrolü | **hiç** | |
| Supabase güvenlik/performans denetimi | uygulanamaz | Şema henüz hiçbir projede yok |

## Tamamlananlar
- **Dolabım:** parça ekle/düzenle/sil, kamera ya da galeri, fotoğrafı 1024px'e küçültüp kalıcı klasöre kaydetme, arama, kategori ve durum süzgeci, favori.
- **Bakım:** temiz / ütülü / ütü bekliyor / kirli; toplu işlem; giyim sayacıyla otomatik kirlenme (üst-elbise 1, alt 3, dış giyim 8; ayakkabı-çanta-aksesuar hiç).
- **Bugün:** konum + Open-Meteo hava durumu (1 saat önbellek, çevrimdışı eski veri), hava uyarıları, 3 kombin önerisi, tarz süzgeci, yarın önizlemesi.
- **Kombinler:** tarz ve hava süzgeci, "daha fazla göster", kaydet/sil, "giydim".
- **Eksikler:** "Bunu alırsan N kombin daha" (36 parçalık katalog), dolap notları.
- **Bildirim:** sabah bildirimi (saat seçilir), önümüzdeki 4 günün tahminiyle planlanır.
- **Kombin motoru** (`src/domain`): renk uyumu, desen cezası, tarz farkı, mevsim ortaklığı, kalınlık–sıcaklık eşleşmesi, yağmur/rüzgâr cezaları, çeşitlilik. Saf TypeScript, testli.
- **Yerel veritabanı** ve **Supabase şeması taslağı** (RLS ve fotoğraf kovası politikalarıyla; uygulanmadı).
- Fotoğraftan otomatik tanıma için **Edge Function taslağı** (dağıtılmadı, uygulamaya bağlı değil).

## Yapılmadı / eksik
- Hesap girişi, bulut yedek, cihazlar arası senkron.
- Fotoğraftan otomatik tanıma (tür/renk şu an elle seçiliyor).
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

## Çalıştırma
`README.md` içinde. Kısaca: `npm install` → `npx expo start` → Expo Go ile QR.
