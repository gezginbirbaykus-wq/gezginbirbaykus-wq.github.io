/**
 * admin/ui-il.js — İl formu ve liste UI
 * Clean Architecture: direkt Container kullanır
 */
import { getContainer } from '../infrastructure/DIContainer.js';
import { uploadAlaniBagla, fotoKaldir } from './upload.js';
import { goster } from './utils.js';

const container = getContainer();
let _iller = [];
let _onKayitRef = null;

// ── Dışa açık API ─────────────────────────────────────────────────────────

export async function illeriYukle() {
  const entities = await container.il.getAll().execute();
  _iller = entities.map(e => ({
    id:           e.id,
    ad:           e.ad,
    ulkeId:       e.ulkeId,
    plaka:        e.plaka,
    fotograf:     e.fotograf,
    kapakFotograf: e.kapakFotograf,
  }));
  _iller.sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
  _renderListe();
}

export function getIller() {
  return _iller;
}

export function ilFormBagla(getUlkeler, onKayit) {
  _uploadBagla();
  _formOlaylariBagla(getUlkeler, onKayit);
  _onKayitRef = onKayit; // sil işleminde de kullanmak için
}
  _formOlaylariBagla(getUlkeler, onKayit);
}

/** Ülke select'ini doldur. */
export function ilSelectleriniDoldur(ulkeler) {
  const ilUlkeEl = document.getElementById('il-ulke');
  if (ilUlkeEl) {
    ilUlkeEl.innerHTML =
      '<option value="">— Ülke Seç —</option>' +
      ulkeler.map(u => `<option value="${u.id}">${u.ad}</option>`).join('');
  }
}

// ── Render ────────────────────────────────────────────────────────────────

function _renderListe(ulkeler = []) {
  const liste = document.getElementById('il-listesi');
  if (!_iller.length) {
    liste.innerHTML = '<p style="color:#6E6E63;font-size:0.9rem;">Henüz il eklenmemiş.</p>';
    return;
  }
  liste.innerHTML = _iller.map(il => {
    const ulke = ulkeler.find(u => u.id === il.ulkeId);
    return `
      <div class="list-item">
        <div class="list-item-info">
          <h4>${il.ad}</h4>
          <p>${ulke ? ulke.ad : ''}${il.plaka ? ' — ' + il.plaka : ''}</p>
        </div>
        <div class="list-item-actions">
          <button class="btn btn-secondary btn-sm" data-id="${il.id}" data-action="duzenle">Düzenle</button>
          <button class="btn btn-danger btn-sm"    data-id="${il.id}" data-action="sil">Sil</button>
        </div>
      </div>`;
  }).join('');

  liste.querySelectorAll('button[data-action="duzenle"]').forEach(btn =>
    btn.addEventListener('click', () => _duzenle(btn.dataset.id)));
  liste.querySelectorAll('button[data-action="sil"]').forEach(btn =>
    btn.addEventListener('click', () => _sil(btn.dataset.id)));
}

export function ilListesiniGuncelle(ulkeler) {
  _renderListe(ulkeler);
}

// ── Form işlemleri ────────────────────────────────────────────────────────

function _uploadBagla() {
  uploadAlaniBagla(
    'il-story-dosya', 'il-story-img', 'il-story-preview',
    'il-story-upload-area', 'il-fotograf', 1,
  );
}

function _formOlaylariBagla(getUlkeler, onKayit) {
  document.getElementById('il-form').addEventListener('submit', async e => {
    e.preventDefault();
    const btn    = document.getElementById('il-kaydet-btn');
    const editId = document.getElementById('il-edit-id').value;
    const eski   = btn.textContent;
    btn.disabled = true; btn.textContent = 'Kaydediliyor...';

    try {
      const data = {
        ulkeId:   document.getElementById('il-ulke').value,
        ad:       document.getElementById('il-ad').value.trim(),
        plaka:    document.getElementById('il-plaka').value.trim(),
        fotograf: document.getElementById('il-fotograf').value,
      };

      if (editId) {
        await container.il.update().execute(editId, data);
        goster('il-alert', 'İl güncellendi!');
      } else {
        await container.il.create().execute(data);
        goster('il-alert', 'İl başarıyla eklendi!');
      }

      _formuSifirla();
      await illeriYukle();
      _renderListe(getUlkeler());
      if (onKayit) onKayit();
    } catch (err) {
      goster('il-alert', 'Hata: ' + err.message, 'error');
    } finally {
      btn.disabled = false; btn.textContent = eski;
    }
  });

  document.getElementById('il-iptal-btn').addEventListener('click', _formuSifirla);
}

function _duzenle(id) {
  const il = _iller.find(i => i.id === id);
  if (!il) return;

  document.getElementById('il-edit-id').value  = id;
  document.getElementById('il-ulke').value     = il.ulkeId   || '';
  document.getElementById('il-ad').value       = il.ad       || '';
  document.getElementById('il-plaka').value    = il.plaka    || '';
  document.getElementById('il-fotograf').value = il.fotograf || '';

  _previewGuncelle('il-story', il.fotograf);

  document.getElementById('il-form-baslik').textContent = 'İl Düzenle';
  document.getElementById('il-kaydet-btn').textContent  = 'Değişiklikleri Kaydet';
  document.getElementById('il-iptal-btn').style.display = '';
  document.getElementById('il-form').scrollIntoView({ behavior: 'smooth' });
}

async function _sil(id) {
  if (!confirm('Bu ili silmek istediğine emin misin?')) return;
  try {
    await container.il.delete().execute(id);
    await illeriYukle();
    if (_onKayitRef) _onKayitRef(); // select'leri güncelle
    goster('il-alert', 'İl silindi.');
  } catch (err) {
    goster('il-alert', 'Hata: ' + err.message, 'error');
  }
}

function _formuSifirla() {
  document.getElementById('il-form').reset();
  document.getElementById('il-edit-id').value           = '';
  document.getElementById('il-form-baslik').textContent = 'Yeni İl Ekle';
  document.getElementById('il-kaydet-btn').textContent  = 'İl Ekle';
  document.getElementById('il-iptal-btn').style.display = 'none';
  fotoKaldir('il-story-dosya', 'il-story-img', 'il-story-preview', 'il-story-upload-area', 'il-fotograf');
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
