# Dolap – akıllı gardırop uygulaması

Kadınlar için gardırop yönetimi ve kombin önerisi. Expo (React Native) + TypeScript, veriler şimdilik cihazda (SQLite).

## Neler yapar
- **Dolabım:** Fotoğraf çek/seç; **renk, desen, kırışıklık ve silüet cihazda ölçülür; bu ölçülerden fotoğrafın hiçbir pikseli kullanılmadan sıfırdan yeni bir 2,5D kıyafet nesnesi çizilir** (parça türünü sen seçersin). Tarz, kalınlık, mevsim ve isteğe bağlı kalıp/boy/kol/kumaş bilgisiyle kaydet; ara ve süz.
- **Bakım:** Temiz / ütülü / ütü bekliyor / kirli durumları. Kombin giyilince parçalar eşiğe göre otomatik kirli olur (üst ve elbise 1, alt 3, dış giyim 8 giyim).
- **Bugün:** Konumuna göre hava durumuna (Open-Meteo) uygun kombinler, hava uyarıları (şemsiye, katmanlı giyin vb.), yarının önizlemesi.
- **Kombinler:** Renk uyumu, tarz, mevsim, kalınlık, kalıp ve kumaş kurallarıyla üretilir, **manken görünümünde** üretilen nesnelerle izlenebilir; yalnızca temiz/ütülü parçalar kullanılır. Kaydedilebilir, "giydim" ile işlenir.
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
Ayrıntılar `docs/DURUM.md` ve `docs/PLAN.md` içinde. Kısaca:
- **Sunucu/hesap:** giriş, bulut yedek ve cihazlar arası senkron yok; veri yalnızca telefonda. Şema `supabase/migrations/0001_init.sql` içinde hazır ama hiçbir projeye uygulanmadı.
- **Parça türü tanıma** (üst/alt/ayakkabı), **gerçek 3D** ve **sanal deneme** yok; nesne 2,5D ve fotoğrafın aynısı değil, ona benzeyen stilize bir modeldir. Renk/desen/kırışıklık tahmini gerçek fotoğrafla kalibre edilmedi.
- Bildirimler uygulama açıldığında planlanır (arka plan yenilemesi yok).
- Ücretli API kullanılmaz; `supabase/functions/analyze-garment` kullanılmayan bir taslaktır ve en sonda silinecek.
