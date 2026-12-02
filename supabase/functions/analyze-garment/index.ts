// Fotoğraftan kıyafet özelliklerini çıkarır (kategori, renk, desen, tarz, kalınlık, mevsim).
// KULLANILMIYOR: ücretli API kullanılmayacağı için (docs/KAYIT.md K11) uygulama bu fonksiyonu çağırmaz,
// dağıtılmadı ve hiçbir projeye kurulmayacak. En sonda silinecek.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';

const CATEGORIES = ['top', 'bottom', 'dress', 'outerwear', 'shoes', 'bag', 'accessory'];
const COLORS = ['siyah','beyaz','krem','bej','gri','kahve','camel','jean','lacivert','kirmizi','bordo','pembe','turuncu','sari','hardal','zeytin','yesil','turkuaz','mavi','mor','lila'];
const PATTERNS = ['duz', 'cizgili', 'kareli', 'cicekli', 'desenli'];
const STYLES = ['spor', 'gunluk', 'is', 'sik'];
const SEASONS = ['ilkbahar', 'yaz', 'sonbahar', 'kis'];

const PROMPT = `Fotoğraftaki tek kıyafet/ayakkabı/çanta/aksesuarı analiz et. Yalnızca şu JSON'u döndür:
{"name": "kısa Türkçe ad", "category": one of ${CATEGORIES.join('|')}, "color": one of ${COLORS.join('|')},
"pattern": one of ${PATTERNS.join('|')}, "style": one of ${STYLES.join('|')}, "warmth": 1-5 (1 çok ince, 5 çok kalın),
"seasons": subset of ${SEASONS.join('|')}}`;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST bekleniyor' }, 405);
  const { imageBase64, mediaType = 'image/jpeg' } = await req.json().catch(() => ({}));
  if (!imageBase64 || typeof imageBase64 !== 'string') return json({ error: 'imageBase64 gerekli' }, 400);
  if (imageBase64.length > 6_000_000) return json({ error: 'Görsel çok büyük' }, 413);

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': Deno.env.get('ANTHROPIC_API_KEY') ?? '',
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: 'claude-haiku-5-5',
      max_tokens: 300,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: mediaType, data: imageBase64 } },
          { type: 'text', text: PROMPT },
        ],
      }],
    }),
  });
  if (!res.ok) return json({ error: 'Analiz servisi hata verdi' }, 502);

  const text: string = (await res.json()).content?.[0]?.text ?? '';
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return json({ error: 'Analiz sonucu okunamadı' }, 502);
  try {
    const r = JSON.parse(match[0]);
    // Modelin çıktısını doğrula; geçersiz değerleri at.
    return json({
      name: typeof r.name === 'string' ? r.name.slice(0, 60) : '',
      category: CATEGORIES.includes(r.category) ? r.category : null,
      color: COLORS.includes(r.color) ? r.color : null,
      pattern: PATTERNS.includes(r.pattern) ? r.pattern : 'duz',
      style: STYLES.includes(r.style) ? r.style : 'gunluk',
      warmth: Number.isInteger(r.warmth) && r.warmth >= 1 && r.warmth <= 5 ? r.warmth : 2,
      seasons: Array.isArray(r.seasons) ? r.seasons.filter((s: string) => SEASONS.includes(s)) : [],
    });
  } catch {
    return json({ error: 'Analiz sonucu okunamadı' }, 502);
  }
});
