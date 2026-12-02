# Dolap – Bitirme Planı

_Oluşturma: 2026-12-02. Sorumlu: Claude. Karar veren: Ata._
Her aşamanın **çıkış ölçütü** vardır; ölçüt sağlanmadan sonraki aşamaya geçilmez.
"Ata" yazan adımlar yalnızca Ata'nın yapabileceği şeylerdir (cihaz, hesap, ödeme).

## Aşama 0 – Sağlamlaştırma (Claude, cihaz gerekmez)
- [ ] ESLint yapılandırması kur, `npx expo lint` temiz çalışsın.
- [ ] GitHub Actions: her push'ta `npm ci`, `typecheck`, `test`.
- [ ] Kullanılmayan bağımlılıkları belirle ve temizle (expo-router eş bağımlılıklarına dokunma).
- [ ] R3 (artık fotoğraf dosyaları) ve R4 (toplu işlem onayı) düzeltmeleri.
- [ ] Veritabanı katmanı için test (bellek içi SQLite ile `markWorn`, `setStatus` kuralları ve v1→v2 migrasyonu).
- [ ] `analyze-garment` Edge Function'ı en sonda sil (K11) — silmeden önce Ata onayı.
- [ ] Şehir seçme (konum izni yoksa) ve konum adı gösterimi (R9).
- [ ] Gerçek ikon/açılış ekranı için tasarım yönü kararı (bkz. KAYIT, açık soru A3).

**Çıkış ölçütü:** lint + typecheck + test CI'da yeşil.

## Aşama 1 – Gerçek cihazda doğrulama (Ata + Claude)
- [ ] Ata: `README.md` adımlarıyla uygulamayı telefonda aç. Açılmazsa (R1): Expo hesabı aç, `npx eas-cli@latest build --profile development`, çıkan derlemeyi telefona kur.
- [ ] Ata: şu akışı dene ve her adımda ekran görüntüsü/hata mesajı gönder: parça ekle (kamera + galeri) → durum değiştir → Bugün'de kombin → "giydim" → Bakım → Eksikler → bildirim aç.
- [ ] Claude: bulguları `DURUM.md` sorun tablosuna işler, hepsini düzeltir.
- [ ] Claude: kombin eşiklerini Ata'nın gerçek dolabıyla ayarlar (R2): saçma çıkan kombinlerin listesi → test senaryosuna dönüştürülür.

**Çıkış ölçütü:** Ata'nın gerçek dolabıyla ana akış hatasız; önerilen kombinlerin çoğunu Ata "giyerim" bulur.

## Aşama 2 – Fotoğraftan tanıma (cihazda, ücretsiz — K11)
Ücretli API ve sunucu fonksiyonu kullanılmaz; her şey telefonda çalışır.
- [x] Renk, desen, kırışıklık tahmini (klasik görüntü işleme), formu otomatik doldurma, yeniden analiz (2026-12-02; sentetik testlerle).
- [x] Ayrıntılı kıyafet kartı (kalıp, boy, kol, kumaş) ve motor kuralları.
- [x] Manken görünümü.
- [x] **Fotoğraftan sıfırdan 2,5D kıyafet nesnesi** (ölçü çıkar → vektör olarak üret; piksel kullanılmaz). Dolap, kombin, form önizleme ve mankende kullanılıyor (2026-12-02).
- [ ] **Kalibrasyon (Ata + Claude):** Ata 30+ gerçek fotoğraf (farklı ışık/zemin) ile dener; yanlışlar listelenir, `vision.ts` eşikleri ve testleri güncellenir. Çiçekli desen ayrımı bu aşamada değerlendirilir (R12).
- [ ] **2b – Parça türü tanıma (Claude, geliştirme derlemesi gerekir):** ücretsiz, cihaz içi bir görüntü etiketleyici (ör. ML Kit görüntü etiketleme gibi bir kütüphane) denenecek. Yerel (native) modül olduğu için Expo Go'da çalışmaz; EAS geliştirme derlemesi ve gerçek cihaz testi şart. Etiketler tür eşlemesi (Shoe→ayakkabı, Jeans→alt…) ile doğruluğu ölçülmeden açılmaz. Yeterli doğruluk çıkmazsa elle seçim kalır.
- [ ] **2c – Nesne kalitesi ve 3D (Claude, gerçek cihaz/fotoğraf gerekir):**
  - Ayakkabı, çanta, aksesuar için fotoğraftan ölçü (yan görünüm silüeti) ve topuk/bot ayrımının ölçüden yapılması (R16).
  - Kıvrım çizgilerinin fotoğraftaki kırışıklık konumuna göre yerleştirilmesi (R20); desen sıklığı/renk ölçümünün gerçek fotoğrafla kalibrasyonu.
  - Manken hizalama ve oran ince ayarı (R19); mankende dokunarak döndürme (hareketle eğim).
  - **Gerçek 3D:** silüet ve ölçülerden "şişirilmiş" bir mesh üretip cihazda (ör. `expo-gl` + `three`) göstermek ücretsiz ve cihaz içi tek yol; geliştirme derlemesi ve cihaz testi gerekir. Tek fotoğraftan yapay zekâyla 3D model üretimi ücretli/bulut olduğu için yapılmaz (K11). Önce 2,5D'nin cihazda beğenilip beğenilmediğine bakılır; karar Ata'da.
- [ ] Sanal deneme: yalnızca ücretsiz ve cihaz içi bir yol bulunursa; aksi halde ertelenir (K11). Karar Ata'da.

**Çıkış ölçütü:** gerçek fotoğraflarda renk isabeti ≥ %85 (ölçülüp `DURUM.md`'ye yazılır); düşük güvende alan hiç doldurulmaz ve kullanıcıya açıkça söylenir.

## Aşama 3 – Ürün derinliği
- [ ] Giyim geçmişi ve istatistik (en çok/az giyilenler, "6 aydır giymedin").
- [ ] Kombin planlayıcı: hafta için kombin atama, takvim görünümü.
- [ ] Bavul/seyahat modu: gün sayısı + hava → parça listesi.
- [ ] Eksik analizini genişlet: dış giyim/çanta/aksesuar etkisi (K6 kararını yeniden değerlendir).
- [ ] Alışveriş önerisine "dolabımda benzeri var" uyarısı ve favori listesi.
- [ ] Erişilebilirlik turu (ekran okuyucu etiketleri, büyük yazı boyutu, kontrast) ve karanlık mod kontrolü.
- [ ] Yedek al/geri yükle (dosya dışa aktarma) — hesap öncesi güvenlik ağı.

**Çıkış ölçütü:** Ata'nın seçtiği öncelikli 3 özellik tamam ve cihazda doğrulanmış (öncelik sırasını Ata belirler).

## Aşama 4 – Hesap, bulut yedek ve senkron
Önkoşul: Supabase projesi kararı (K4). **OlguDB ve Olgu Temizlik'e asla dokunulmaz (K12).**
- [ ] Ata: hangi Supabase projesi (K4) ve plan kararı.
- [ ] Claude: `supabase/migrations/0001_init.sql` uygula; `get_advisors` (güvenlik + performans) temiz çıksın; RLS'i iki farklı kullanıcıyla dene.
- [ ] Claude: giriş (e-posta + Apple/Google), yerel veriyi hesaba taşıma (ilk girişte tek seferlik içe aktarma), fotoğrafları `garments` kovasına yükleme.
- [ ] Çakışma stratejisi: `updated_at` ile son yazan kazanır (basit); silme için tombstone.
- [ ] Hesap silme (mağaza zorunluluğu): tüm veri ve fotoğraflar.

**Çıkış ölçütü:** iki cihazda aynı hesapla dolap eşitleniyor; başka kullanıcının verisine erişim denemesi reddediliyor.

## Aşama 5 – Yayın
- [ ] Ata: Apple Developer (yıllık ücretli) ve Google Play (tek seferlik ücretli) hesapları, Expo hesabı.
- [ ] Claude: gizlilik politikası (kamera, fotoğraf, konum, bildirim, hesap verisi) ve veri güvenliği formları için metin taslağı.
- [ ] Claude: `eas.json` üretim profili, sürüm numaraları, `app.json` kimlikleri (`app.dolap.wardrobe` değişecekse YAYINDAN ÖNCE), mağaza görselleri/açıklamaları (TR).
- [ ] Dahili test (TestFlight / Play iç test) → Ata + birkaç kullanıcı → sorun listesi.
- [ ] Hata izleme (ör. Sentry) ve çökme raporu kararı.
- [ ] Mağazaya gönderim.

**Çıkış ölçütü:** her iki mağazada inceleme onayı; ilk 1 hafta çökme oranı izlenir.

## Sırayla ilerleme önerisi
`0 → 1` hemen (Aşama 1 gerçek fotoğraflarla Aşama 2 kalibrasyonunu da kapsar). `2b` geliştirme derlemesi sonrası. `4` Supabase kararına bağlı. `3` Ata'nın önceliğine göre araya girer. `5` en son.

## Ata'dan beklenen kararlar (özet)
1. Aşama 1'de cihaz denemesi ve geri bildirim.
2. Supabase projesi/plan kararı (K4).
3. Marka/ikon yönü (A3).
4. Aşama 3 öncelik sırası.
5. Mağaza hesapları (Aşama 5).
