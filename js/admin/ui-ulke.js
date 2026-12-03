/**
 * admin/ui-ulke.js — Ülke formu ve liste UI
 * Clean Architecture: direkt Container kullanır
 */
import { getContainer } from '../infrastructure/DIContainer.js';
import { uploadAlaniBagla, fotoKaldir } from './upload.js';
import { goster } from './utils.js';

const container = getContainer();
let _ulkeler = [];

// ── Dışa açık API ─────────────────────────────────────────────────────────

export async function ulkeleriYukle() {
  const entities = await container.ulke.getAll().execute();
  _ulkeler = entities.map(e => ({
    id:       e.id,
    ad:       e.ad,
    fotograf: e.fotograf,
    aciklama: e.aciklama,
    kod:      e.kod || null,
  }));
  _ulkeler.sort((a, b) => {
    const aTr = a.ad.replace(/^\W+/, '').toLowerCase().startsWith('türkiye');
    const bTr = b.ad.replace(/^\W+/, '').toLowerCase().startsWith('türkiye');
    if (aTr && !bTr) return -1;
    if (!aTr && bTr) return  1;
    return a.ad.localeCompare(b.ad, 'tr');
  });
  _renderListe();
}

export function getUlkeler() {
  return _ulkeler;
}

export function ulkeFormBagla(onKayit) {
  _uploadBagla();
  _formOlaylariBagla(onKayit);
}

// ── Render ────────────────────────────────────────────────────────────────

function _renderListe() {
  const liste = document.getElementById('ulke-listesi');
  if (!_ulkeler.length) {
    liste.innerHTML = '<p style="color:#6E6E63;font-size:0.9rem;">Henüz ülke eklenmemiş.</p>';
    return;
  }
  liste.innerHTML = _ulkeler.map(u => `
    <div class="list-item">
      <div class="list-item-info"><h4>${u.ad}</h4></div>
      <div class="list-item-actions">
        <button class="btn btn-secondary btn-sm" data-id="${u.id}" data-action="duzenle">Düzenle</button>
        <button class="btn btn-danger btn-sm"    data-id="${u.id}" data-action="sil">Sil</button>
      </div>
    </div>`).join('');

  liste.querySelectorAll('button[data-action="duzenle"]').forEach(btn =>
    btn.addEventListener('click', () => _duzenle(btn.dataset.id)));
  liste.querySelectorAll('button[data-action="sil"]').forEach(btn =>
    btn.addEventListener('click', () => _sil(btn.dataset.id)));
}

// ── Form işlemleri ────────────────────────────────────────────────────────

function _uploadBagla() {
  uploadAlaniBagla(
    'ulke-story-dosya', 'ulke-story-img', 'ulke-story-preview',
    'ulke-story-upload-area', 'ulke-fotograf', 1,
  );
}

function _formOlaylariBagla(onKayit) {
  document.getElementById('ulke-form').addEventListener('submit', async e => {
    e.preventDefault();
    const btn    = document.getElementById('ulke-kaydet-btn');
    const editId = document.getElementById('ulke-edit-id').value;
    const eski   = btn.textContent;
    btn.disabled = true; btn.textContent = 'Kaydediliyor...';

    try {
      const data = {
        ad:       document.getElementById('ulke-ad').value.trim(),
        fotograf: document.getElementById('ulke-fotograf').value,
        kod:      document.getElementById('ulke-kod')?.value.trim().toUpperCase() || null,
        aciklama: document.getElementById('ulke-aciklama')?.value.trim() ?? (editId ? (_ulkeler.find(u => u.id === editId)?.aciklama ?? '') : ''),
      };

      if (editId) {
        await container.ulke.update().execute(editId, data);
        goster('ulke-alert', 'Ülke güncellendi!');
      } else {
        await container.ulke.create().execute(data);
        goster('ulke-alert', 'Ülke başarıyla eklendi!');
      }

      _formuSifirla();
      await ulkeleriYukle();
      if (onKayit) onKayit();
    } catch (err) {
      goster('ulke-alert', 'Hata: ' + err.message, 'error');
    } finally {
      btn.disabled = false; btn.textContent = eski;
    }
  });

  document.getElementById('ulke-iptal-btn').addEventListener('click', _formuSifirla);
}

function _duzenle(id) {
  const ulke = _ulkeler.find(u => u.id === id);
  if (!ulke) return;

  document.getElementById('ulke-edit-id').value  = id;
  document.getElementById('ulke-ad').value       = ulke.ad || '';
  document.getElementById('ulke-fotograf').value = ulke.fotograf || '';
  const kodEl = document.getElementById('ulke-kod');
  if (kodEl) kodEl.value = ulke.kod || '';
  const aciklamaEl = document.getElementById('ulke-aciklama');
  if (aciklamaEl) aciklamaEl.value = ulke.aciklama || '';

  _previewGuncelle('ulke-story', ulke.fotograf);

  document.getElementById('ulke-form-baslik').textContent = 'Ülke Düzenle';
  document.getElementById('ulke-kaydet-btn').textContent  = 'Değişiklikleri Kaydet';
  document.getElementById('ulke-iptal-btn').style.display = '';
  document.getElementById('ulke-form').scrollIntoView({ behavior: 'smooth' });
}

async function _sil(id) {
  if (!confirm('Bu ülkeyi silmek istediğine emin misin?')) return;
  try {
    await container.ulke.delete().execute(id);
    await ulkeleriYukle();
    goster('ulke-alert', 'Ülke silindi.');
  } catch (err) {
    goster('ulke-alert', 'Hata: ' + err.message, 'error');
  }
}

function _formuSifirla() {
  document.getElementById('ulke-form').reset();
  document.getElementById('ulke-edit-id').value           = '';
  document.getElementById('ulke-form-baslik').textContent = 'Yeni Ülke Ekle';
  document.getElementById('ulke-kaydet-btn').textContent  = 'Ülke Ekle';
  document.getElementById('ulke-iptal-btn').style.display = 'none';
  fotoKaldir('ulke-story-dosya', 'ulke-story-img', 'ulke-story-preview', 'ulke-story-upload-area', 'ulke-fotograf');
}

function _previewGuncelle(prefix, url) {
  const img     = document.getElementById(`${prefix}-img`);
  const preview = document.getElementById(`${prefix}-preview`);
  const ph      = document.getElementById(`${prefix}-upload-area`)?.querySelector('.upload-placeholder');

  if (url) {
    if (img)     img.src = url;
    if (preview) preview.style.display = '';
    if (ph)      ph.style.display = 'none';
  } else {
    if (preview) preview.style.display = 'none';
    if (ph)      ph.style.display = '';
  }
}
