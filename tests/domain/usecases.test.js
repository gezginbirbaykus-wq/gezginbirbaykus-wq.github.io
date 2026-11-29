/**
 * Use Case testleri — In-Mery mock repository'lerle, Firebase'siz.
 * Çalıştırma: node --test tests/
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { CreateUlke } from '../../js/domain/usecases/ulke/CreateUlke.js';
import { UpdateUlke } from '../../js/domain/usecases/ulke/UpdateUlke.js';
import { DeleteUlke } from '../../js/domain/usecases/ulke/DeleteUlke.js';
import { CreateIl } from '../../js/domain/usecases/il/CreateIl.js';
import { DeleteIl } from '../../js/domain/usecases/il/DeleteIl.js';
import { CreateIlce } from '../../js/domain/usecases/ilce/CreateIlce.js';
import { UpdateIlce } from '../../js/domain/usecases/ilce/UpdateIlce.js';
import { DeleteIlce } from '../../js/domain/usecases/ilce/DeleteIlce.js';
import { SaveHaritaEslesme } from '../../js/domain/usecases/harita/SaveHaritaEslesme.js';

import {
  InMemoryUlkeRepository,
  InMemoryIlRepository,
  InMemoryIlceRepository,
  InMemoryHaritaRepository,
} from '../mocks/InMemoryRepositories.js';

// Her test kendi verisini kurar
function sahneKur() {
  const ulkeRepo = new InMemoryUlkeRepository([{ id: 'u1', ad: 'Türkiye' }]);
  const ilRepo   = new InMemoryIlRepository([{ id: 'i1', ad: 'Tekirdağ', ulkeId: 'u1', plaka: 59 }]);
  const ilceRepo = new InMemoryIlceRepository([{ id: 'c1', ad: 'Çorlu', ilId: 'i1', puan: 4, durum: 'gezildi' }]);
  const haritaRepo = new InMemoryHaritaRepository([{ docId: 'h1', svgId: '42', ilceId: 'c1', puan: 4, ulke: 'TR' }]);
  return { ulkeRepo, ilRepo, ilceRepo, haritaRepo };
}

// ── CreateUlke ─────────────────────────────────────────────────────────────

test('CreateUlke: yeni ülke eklenir', async () => {
  const { ulkeRepo } = sahneKur();
  const uc = new CreateUlke(ulkeRepo);
  const id = await uc.execute({ ad: 'Sırbistan' });
  assert.ok(id);
  const liste = await ulkeRepo.getAll();
  assert.equal(liste.length, 2);
});

test('CreateUlke: duplicate ad reddedilir', async () => {
  const { ulkeRepo } = sahneKur();
  const uc = new CreateUlke(ulkeRepo);
  await assert.rejects(
    () => uc.execute({ ad: 'türkiye' }), // harf duyarsız
    /zaten var/,
  );
});

// ── UpdateUlke ────────────────────────────────────────────────────────────

test('UpdateUlke: ad başka ülkeye aitse reddedilir', async () => {
  const { ulkeRepo } = sahneKur();
  ulkeRepo.create({ ad: 'Sırbistan' });
  const uc = new UpdateUlke(ulkeRepo);
  const srbId = (await ulkeRepo.getAll()).find(u => u.ad === 'Sırbistan').id;
  await assert.rejects(
    () => uc.execute(srbId, { ad: 'Türkiye' }),
    /zaten var/,
  );
});

test('UpdateUlke: kendi adına aynı kalabilir (rename değil)', async () => {
  const { ulkeRepo } = sahneKur();
  const uc = new UpdateUlke(ulkeRepo);
  await uc.execute('u1', { ad: 'Türkiye', fotograf: 'yeni.jpg' });
  const u = await ulkeRepo.getById('u1');
  assert.equal(u.fotograf, 'yeni.jpg');
});

// ── DeleteUlke ────────────────────────────────────────────────────────────

test('DeleteUlke: ili olan ülke silinemez', async () => {
  const { ulkeRepo, ilRepo } = sahneKur();
  const uc = new DeleteUlke(ulkeRepo, ilRepo);
  await assert.rejects(() => uc.execute('u1'), /Önce illeri/);
});

test('DeleteUlke: ilsiz ülke silinir', async () => {
  const { ulkeRepo, ilRepo } = sahneKur();
  await ulkeRepo.create({ ad: 'Sırbistan' });
  const srbId = (await ulkeRepo.getAll()).find(u => u.ad === 'Sırbistan').id;
  const uc = new DeleteUlke(ulkeRepo, ilRepo);
  await uc.execute(srbId);
  assert.equal((await ulkeRepo.getAll()).length, 1);
});

// ── CreateIl ───────────────────────────────────────────────────────────────

test('CreateIl: var olmayan ülkeye il eklenemez', async () => {
  const { ulkeRepo, ilRepo } = sahneKur();
  const uc = new CreateIl(ilRepo, ulkeRepo);
  await assert.rejects(() => uc.execute({ ad: 'X', ulkeId: 'yok' }), /ülke bulunamadı/);
});

// ── DeleteIl ─────────────────────────────────────────────────────────────

test('DeleteIl: ilçesi olan il silinemez', async () => {
  const { ilRepo, ilceRepo } = sahneKur();
  const uc = new DeleteIl(ilRepo, ilceRepo);
  await assert.rejects(() => uc.execute('i1'), /Önce ilçeleri/);
});

// ── CreateIlce ────────────────────────────────────────────────────────────

test('CreateIlce: var olmayan ile ilçe eklenemez', async () => {
  const { ilRepo, ilceRepo } = sahneKur();
  const uc = new CreateIlce(ilceRepo, ilRepo);
  await assert.rejects(() => uc.execute({ ad: 'X', ilId: 'yok' }), /il bulunamadı/);
});

// ── UpdateIlce ────────────────────────────────────────────────────────────

test('UpdateIlce: kısmi güncelleme (sadece puan) diğer alanları bozmaz', async () => {
  const { ilceRepo, ilRepo } = sahneKur();
  // Sahneye zengin ilçe ekle
  ilceRepo._store.set('c1', {
    id: 'c1', ad: 'Çorlu', ilId: 'i1', puan: 4, durum: 'gezildi',
    aciklama: '<p>uzun metin</p>', icerikFotolar: ['1.jpg'],
    haritaEmbed: 'https://maps', instagram: '@x',
  });
  const uc = new UpdateIlce(ilceRepo, ilRepo);
  await uc.execute('c1', { puan: 2 });
  const c = await ilceRepo.getById('c1');
  assert.equal(c.puan, 2);
  assert.equal(c.aciklama, '<p>uzun metin</p>');      // korunmalı
  assert.deepEqual(c.icerikFotolar, ['1.jpg']);       // korunmalı
  assert.equal(c.instagram, '@x');                    // korunmalı
});

test('UpdateIlce: olmayan ilçe hata verir', async () => {
  const { ilceRepo, ilRepo } = sahneKur();
  const uc = new UpdateIlce(ilceRepo, ilRepo);
  await assert.rejects(() => uc.execute('yok', { puan: 3 }), /bulunamadı/);
});

// ── DeleteIlce (orphan temizliği) ─────────────────────────────────────────

test('DeleteIlce: ilçe silinince harita eşleşmesi de silinir', async () => {
  const { ilceRepo, haritaRepo } = sahneKur();
  assert.equal((await haritaRepo.getByUlke('TR')).length, 1); // önce var
  const uc = new DeleteIlce(ilceRepo, haritaRepo);
  await uc.execute('c1');
  assert.equal((await ilceRepo.getById('c1')), null);
  assert.equal((await haritaRepo.getByUlke('TR')).length, 0); // orphan temizlendi
});

// ── SaveHaritaEslesme ─────────────────────────────────────────────────────

test('SaveHaritaEslesme: ilçesiz puan kaydı başarılı', async () => {
  const { haritaRepo, ilceRepo } = sahneKur();
  const uc = new SaveHaritaEslesme(haritaRepo, ilceRepo);
  const id = await uc.execute(null, { svgId: '99', topoAd: 'Silivri', puan: 3, ulke: 'TR' });
  assert.ok(id);
});

test('SaveHaritaEslesme: geçersiz ilceId reddedilir', async () => {
  const { haritaRepo, ilceRepo } = sahneKur();
  const uc = new SaveHaritaEslesme(haritaRepo, ilceRepo);
  await assert.rejects(
    () => uc.execute(null, { svgId: '99', ilceId: 'yok', puan: 3, ulke: 'TR' }),
    /ilçe bulunamadı/,
  );
});

test('SaveHaritaEslesme: geçerli ilceId ile kayıt başarılı', async () => {
  const { haritaRepo, ilceRepo } = sahneKur();
  const uc = new SaveHaritaEslesme(haritaRepo, ilceRepo);
  const id = await uc.execute('h1', { svgId: '42', ilceId: 'c1', puan: 5, ulke: 'TR' });
  assert.equal(id, 'h1'); // mevcut doc güncellendi
  const kayitlar = await haritaRepo.getByUlke('TR');
  assert.equal(kayitlar.find(k => k.docId === 'h1').puan, 5);
});
