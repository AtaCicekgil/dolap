# Dolap – akıllı gardırop uygulaması

Kadınlar için gardırop yönetimi ve kombin önerisi. Expo (React Native) + TypeScript, veriler şimdilik cihazda (SQLite).

## Neler yapar
- **Dolabım:** Fotoğraf çek/seç, tür-renk-tarz-desen-kalınlık-mevsim bilgisiyle kaydet; ara ve süz.
- **Bakım:** Temiz / ütülü / ütü bekliyor / kirli durumları. Kombin giyilince parçalar eşiğe göre otomatik kirli olur (üst ve elbise 1, alt 3, dış giyim 8 giyim).
- **Bugün:** Konumuna göre hava durumuna (Open-Meteo) uygun kombinler, hava uyarıları (şemsiye, katmanlı giyin vb.), yarının önizlemesi.
- **Kombinler:** Renk uyumu, tarz, mevsim ve kalınlık kurallarıyla üretilir; yalnızca temiz/ütülü parçalar kullanılır. Kaydedilebilir, "giydim" ile işlenir.
- **Eksikler:** Dolaba eklenince en çok yeni kombin açan parçaları hesaplar ("Bunu alırsan N kombin daha yapabilirsin").
- **Bildirim:** Her sabah, o günün tahminine göre kombin bildirimi (Ayarlar'dan açılır).

## Proje kaydı
Durum, plan ve kararlar: [`docs/DURUM.md`](docs/DURUM.md), [`docs/PLAN.md`](docs/PLAN.md), [`docs/KAYIT.md`](docs/KAYIT.md).

## Çalıştırma
```bash
npm install
npx expo start        # Expo Go ya da geliştirme derlemesi ile telefonda aç
npm test              # kombin motoru testleri
npm run typecheck
```
Kamera, konum ve bildirim gerçek cihazda denenmelidir. Mağaza derlemesi: `npx eas-cli@latest build`.

## Yapı
- `src/domain/` – saf TypeScript kombin motoru (renk uyumu, kombin üretimi, eksik analizi, hava), testli.
- `src/db/` – yerel SQLite şeması ve depo fonksiyonları.
- `src/services/` – fotoğraf, hava durumu, bildirim.
- `src/app/` – Expo Router ekranları.
- `supabase/` – **henüz uygulanmamış** sunucu şeması (`migrations/0001_init.sql`) ve fotoğraftan otomatik etiketleme için Edge Function taslağı.

## Henüz yapılmayanlar
- **Sunucu/hesap:** Giriş, bulut yedek ve cihazlar arası senkron yok; veri yalnızca telefonda. Şema `supabase/migrations/0001_init.sql` içinde hazır; bir Supabase projesine uygulayıp uygulamaya bir senkron katmanı eklemek gerekir.
- **Fotoğraftan otomatik tanıma:** Şu an tür/renk elle seçilir. `supabase/functions/analyze-garment` bunu Claude görsel analiziyle yapacak şekilde yazıldı ama deploy edilmedi ve uygulamaya bağlanmadı.
- Bildirimler uygulama açıldığında planlanır (arka plan yenilemesi yok).
