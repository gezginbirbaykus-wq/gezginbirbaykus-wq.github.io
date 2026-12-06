/**
 * Entity validation testleri
 * Çalıştırma: node --test tests/
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { Ulke } from '../../js/domain/entities/Ulke.js';
import { Il } from '../../js/domain/entities/Il.js';
import { Ilce } from '../../js/domain/entities/Ilce.js';
import { HaritaEslesme } from '../../js/domain/entities/HaritaEslesme.js';

// ── Ulke ───────────────────────────────────────────────────────────────────

test('Ulke: geçerli veri oluşturulur', () => {
  const u = new Ulke({ ad: 'Türkiye', fotograf: 'x.jpg' });
  assert.equal(u.ad, 'Türkiye');
  assert.equal(u.fotograf, 'x.jpg');
});

test('Ulke: boş ad hata fırlatır', () => {
  assert.throws(() => new Ulke({ ad: '   ' }), /boş olamaz/);
});

test('Ulke: 100+ karakter ad hata fırlatır', () => {
  assert.throws(() => new Ulke({ ad: 'a'.repeat(101) }), /100 karakter/);
});

// ── Il ─────────────────────────────────────────────────────────────────────

test('Il: geçerli veri oluşturulur', () => {
  const i = new Il({ ad: 'İstanbul', ulkeId: 'u1', plaka: '34' });
  assert.equal(i.plaka, '34'); // string olarak kalır
});

test('Il: ulkeId olmadan hata fırlatır', () => {
  assert.throws(() => new Il({ ad: 'İstanbul' }), /ülkeye bağlı/);
});

test('Il: geçersiz plaka hata fırlatır', () => {
  assert.throws(() => new Il({ ad: 'X', ulkeId: 'u1', plaka: '  ' }), /geçersiz/);
});

test('Il: string plaka (BG-01) kabul edilir', () => {
  const i = new Il({ ad: 'X', ulkeId: 'u1', plaka: 'BG-01' });
  assert.equal(i.plaka, 'BG-01');
});

test('Il: sifirla baslayan plaka (06) string kalir', () => {
  const i = new Il({ ad: 'X', ulkeId: 'u1', plaka: '06' });
  assert.equal(i.plaka, '06');
});

test('Il: plaka boş string null olur', () => {
  const i = new Il({ ad: 'X', ulkeId: 'u1', plaka: '' });
  assert.equal(i.plaka, null);
});

// ── Ilce ────────────────────────────────────────────────────────────────────

test('Ilce: tüm içerik alanları korunur', () => {
  const data = {
    ad: 'Kadıköy', ilId: 'i1',
    aciklama: '<p>test</p>',
    kapakFotograf: 'kapak.jpg',
    icerikFotolar: ['a.jpg', 'b.jpg'],
    haritaEmbed: 'https://maps',
    instagram: '@test',
    durum: 'gezildi',
    puan: 5,
  };
  const c = new Ilce(data);
  assert.equal(c.aciklama, '<p>test</p>');
  assert.equal(c.kapakFotograf, 'kapak.jpg');
  assert.deepEqual(c.icerikFotolar, ['a.jpg', 'b.jpg']);
  assert.equal(c.haritaEmbed, 'https://maps');
  assert.equal(c.instagram, '@test');
  assert.equal(c.durum, 'gezildi');
  assert.equal(c.puan, 5);
});

test('Ilce: toFirestore tüm alanları yazar', () => {
  const c = new Ilce({ ad: 'Kadıköy', ilId: 'i1', aciklama: 'x', durum: 'gezildi' });
  const data = c.toFirestore();
  assert.ok('aciklama' in data);
  assert.ok('kapakFotograf' in data);
  assert.ok('icerikFotolar' in data);
  assert.ok('haritaEmbed' in data);
  assert.ok('instagram' in data);
  assert.ok('durum' in data);
});

test('Ilce: ilId olmadan hata fırlatır', () => {
  assert.throws(() => new Ilce({ ad: 'X' }), /ile bağlı/);
});

test('Ilce: puan > 5 hata fırlatır', () => {
  assert.throws(() => new Ilce({ ad: 'X', ilId: 'i1', puan: 6 }), /0-5/);
});

test('Ilce: fromFirestore puan yoksa durumdan türetir', () => {
  const fakeDoc = {
    id: 'doc1',
    data: () => ({ ad: 'X', ilId: 'i1', durum: 'gezildi' }),
  };
  const c = Ilce.fromFirestore(fakeDoc);
  assert.equal(c.puan, 5);
});

test('Ilce: fromFirestore kismen → puan 3', () => {
  const fakeDoc = {
    id: 'doc1',
    data: () => ({ ad: 'X', ilId: 'i1', durum: 'kismen' }),
  };
  const c = Ilce.fromFirestore(fakeDoc);
  assert.equal(c.puan, 3);
});

// ── HaritaEslesme ─────────────────────────────────────────────────────────

test('HaritaEslesme: ilceId olmadan da oluşturulur (sadece puan kaydı)', () => {
  const e = new HaritaEslesme({ svgId: '5', puan: 4, topoAd: 'Çorlu', ulke: 'TR' });
  assert.equal(e.ilceId, null);
  assert.equal(e.puan, 4);
});

test('HaritaEslesme: svgId olmadan hata fırlatmaz (artık opsiyonel)', () => {
  const e = new HaritaEslesme({ topoAd: 'Ayvalık', topoIl: 'Balıkesir', puan: 4 });
  assert.equal(e.puan, 4);
});

test('HaritaEslesme: shapeId alan adı da desteklenir', () => {
  const e = new HaritaEslesme({ shapeId: '12', puan: 2, ulke: 'TR' });
  assert.equal(e.svgId, '12');
  assert.equal(e.shapeId, '12');
});

test('HaritaEslesme: fromFirestore shapeId legacy alanını okur', () => {
  const fakeDoc = {
    id: 'h1',
    data: () => ({ shapeId: '7', ilceId: 'ilce-1', puan: 5 }),
  };
  const e = HaritaEslesme.fromFirestore(fakeDoc, 'TR');
  assert.equal(e.svgId, '7');
  assert.equal(e.ilceId, 'ilce-1');
  assert.equal(e.ulke, 'TR');
});

test('HaritaEslesme: fromFirestore svgId alanını okur', () => {
  const fakeDoc = {
    id: 'h2',
    data: () => ({ svgId: '9', topoAd: 'Novi Sad', topoOkrug: 'Južna', puan: 3 }),
  };
  const e = HaritaEslesme.fromFirestore(fakeDoc, 'SRB');
  assert.equal(e.svgId, '9');
  assert.equal(e.topoOkrug, 'Južna');
  assert.equal(e.ulke, 'SRB');
});
