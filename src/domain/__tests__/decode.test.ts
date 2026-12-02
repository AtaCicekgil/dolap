/// <reference types="node" />
import { describe, expect, it } from 'vitest';
import * as jpeg from 'jpeg-js';
import { base64ToBytes } from '../base64';
import { analyzeImage } from '../vision';

describe('base64 + JPEG çözme hattı', () => {
  it('base64 çözücü Buffer ile aynı sonucu verir', () => {
    for (const s of ['', 'a', 'ab', 'abc', 'abcd', 'Merhaba dünya! 123']) {
      const b64 = Buffer.from(s, 'utf8').toString('base64');
      expect(Buffer.from(base64ToBytes(b64)).toString('utf8')).toBe(s);
    }
  });
  it('JPEG olarak sıkıştırılmış kırmızı parça hâlâ kırmızı okunur', () => {
    const W = 96, H = 128;
    const data = Buffer.alloc(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const inside = x >= 24 && x < 72 && y >= 20 && y < 100;
      [data[i], data[i + 1], data[i + 2], data[i + 3]] = inside ? [214, 40, 40, 255] : [250, 250, 250, 255];
    }
    const encoded = jpeg.encode({ data, width: W, height: H }, 92).data;
    const b64 = Buffer.from(encoded).toString('base64');
    const raw = jpeg.decode(base64ToBytes(b64), { useTArray: true });
    const r = analyzeImage(raw);
    expect(r.color).toBe('kirmizi');
    expect(r.pattern).toBe('duz');
  });
});
