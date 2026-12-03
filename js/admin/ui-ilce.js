/**
 * admin/ui-ilce.js — İlçe formu ve liste UI
 * Clean Architecture: direkt Container kullanır
 */
import { getContainer } from '../infrastructure/DIContainer.js';
import { uploadAlaniBagla, fotoKaldir, icerikFotoYukle, kirpmaAc } from './upload.js';
import { puanRenk } from '../utils/renk.js';
import { editorDoldur, editorSifirla } from './editor.js';
import { goster } from './utils.js';
import { getIller } from './ui-il.js';

const container = getContainer();

let _ilceler        = [];
let _icerikFotolar  = [];

// ── Dışa açık API ─────────────────────────────────────────────────────────

export async function ilceleriYukle(filtreIlId = '') {
  const entities = filtreIlId
    ? await container.ilce.getByIlId().execute(filtreIlId)
    : await container.ilce.getAll().execute();

  _ilceler = entities.map(e => ({
    id:             e.id,
    ad:             e.ad,
    ilId:           e.ilId,
    fotograf:       e.fotograf,
    kapakFotograf:  e.kapakFotograf,
    puan:           e.puan,
    durum:          e.durum,
    aciklama:       e.aciklama,
    icerikFotolar:  e.icerikFotolar,
    haritaEmbed:    e.haritaEmbed,
    instagram:      e.instagram,
  }));
  _ilceler.sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
  _renderListe(getIller());
}

export function getIlceler() {
  return _ilceler;
}

export function ilceFormBagla(getIller, getUlkeler, onKayit) {
  _uploadBagla();
  _icerikFotoBagla();
  _formOlaylariBagla(getIller, getUlkeler, onKayit);
}

/** İlçe formundaki ülke + il + filtre selectlerini doldur. */
export function ilceSelectleriniDoldur(ulkeler, iller) {
  const ulkeEl = document.getElementById('ilce-ulke');
  if (ulkeEl) {
    ulkeEl.innerHTML =
      '<option value="">— Ülke Seç —</option>' +
      ulkeler.map(u => `<option value="${u.id}">${u.ad}</option>`).join('');
  }
  const filtreEl = document.getElementById('ilce-filtre-il');
  if (filtreEl) {
    filtreEl.innerHTML =
      '<option value="">— Tümünü Göster —</option>' +
      iller.map(i => `<option value="${i.id}">${i.ad}</option>`).join('');
  }
}

// ── Render ────────────────────────────────────────────────────────────────

function _renderListe(iller = []) {
  const liste = document.getElementById('ilce-listesi');
  if (!_ilceler.length) {
    liste.innerHTML = '<p style="color:#6E6E63;font-size:0.9rem;">Henüz ilçe eklenmemiş.</p>';
    return;
  }
  liste.innerHTML = '';
  _ilceler.forEach(ilce => {
    const il = iller.find(i => i.id === ilce.ilId);
    const puan = ilce.puan ?? 0;
    const renk = puanRenk(puan);

    const item = document.createElement('div');
    item.className = 'list-item';

    const info = document.createElement('div');
    info.className = 'list-item-info';

    const h4 = document.createElement('h4');
    h4.textContent = ilce.ad;
    if (puan > 0) {
      const small = document.createElement('small');
      small.style.cssText = 'font-weight:400;font-size:0.8rem;';
      const dot = document.createElement('span');
      dot.style.cssText = `display:inline-block;width:10px;height:10px;border-radius:50%;background:${renk};margin-right:4px;vertical-align:middle;`;
      small.appendChild(dot);
      small.appendChild(document.createTextNode(puan));
      h4.appendChild(document.createTextNode(' '));
      h4.appendChild(small);
    }

    const p = document.createElement('p');
    p.textContent = il ? il.ad : '';

    info.appendChild(h4);
    info.appendChild(p);

    const actions = document.createElement('div');
    actions.className = 'list-item-actions';

    const duzenleBtn = document.createElement('button');
    duzenleBtn.className = 'btn btn-secondary btn-sm';
    duzenleBtn.dataset.id = ilce.id;
    duzenleBtn.dataset.action = 'duzenle';
    duzenleBtn.textContent = 'Düzenle';

    const silBtn = document.createElement('button');
    silBtn.className = 'btn btn-danger btn-sm';
    silBtn.dataset.id = ilce.id;
    silBtn.dataset.action = 'sil';
    silBtn.textContent = 'Sil';

    actions.appendChild(duzenleBtn);
    actions.appendChild(silBtn);
    item.appendChild(info);
    item.appendChild(actions);
    liste.appendChild(item);
  });

  liste.querySelectorAll('button[data-action="duzenle"]').forEach(btn =>
    btn.addEventListener('click', () => _duzenle(btn.dataset.id)));
  liste.querySelectorAll('button[data-action="sil"]').forEach(btn =>
    btn.addEventListener('click', () => _sil(btn.dataset.id)));
}

export function ilceListesiniGuncelle(iller) {
  _renderListe(iller);
}

// ── Form işlemleri ────────────────────────────────────────────────────────

function _uploadBagla() {
  uploadAlaniBagla(
    'story-fotograf-dosya', 'story-fotograf-img', 'story-fotograf-preview',
    'story-upload-area', 'ilce-fotograf', 1,
  );
  uploadAlaniBagla(
    'kapak-fotograf-dosya', 'kapak-fotograf-img', 'kapak-fotograf-preview',
    'kapak-upload-area', 'ilce-kapak-fotograf', 16 / 9,
  );
}

function _icerikFotoBagla() {
  const input = document.getElementById('icerik-fotograf-dosya');
  const btn   = document.getElementById('icerik-ekle-btn');
  if (!input || !btn) return;

  input.addEventListener('change', async () => {
    const dosyalar = Array.from(input.files);
    if (!dosyalar.length) return;
    btn.disabled = true; btn.textContent = 'Yükleniyor...';
    await icerikFotoYukle(dosyalar, _icerikFotolar, urls => {
      _icerikFotolar = urls;
      _renderIcerikFotolar();
    });
    input.value = '';
    btn.disabled = false; btn.textContent = '+ Fotoğraf Ekle';
  });
}

function _formOlaylariBagla(getIller, getUlkeler, onKayit) {
  // Ülke seçince illeri filtrele
  document.getElementById('ilce-ulke').addEventListener('change', e => {
    _ilSelectDoldur(e.target.value, getIller());
  });

  // İl filtresi
  document.getElementById('ilce-filtre-il').addEventListener('change', e => {
    ilceleriYukle(e.target.value);
  });

  // Form submit
  document.getElementById('ilce-form').addEventListener('submit', async e => {
    e.preventDefault();
    const btn    = document.getElementById('ilce-kaydet-btn');
    const editId = document.getElementById('ilce-edit-id').value;
    const eski   = btn.textContent;
    btn.disabled = true; btn.textContent = 'Kaydediliyor...';

    try {
      const durumRadio = document.querySelector('input[name="ilce-durum"]:checked');
      const durum = durumRadio ? durumRadio.value : 'gezilmedi';
      // durum → puan eşlemesi (entity ile tutarlı)
      const otoPuan = durum === 'gezildi' ? 5 : durum === 'kismen' ? 3 : durum === 'gecildi' ? 1 : 0;
      const data = {
        ilId:           document.getElementById('ilce-il').value,
        ad:             document.getElementById('ilce-ad').value.trim(),
        durum,
        puan:           otoPuan,
        aciklama:       document.getElementById('ilce-aciklama').value.trim(),
        fotograf:       document.getElementById('ilce-fotograf').value,
        kapakFotograf:  document.getElementById('ilce-kapak-fotograf').value,
        icerikFotolar:  [..._icerikFotolar],
        haritaEmbed:    document.getElementById('ilce-harita').value.trim(),
        instagram:      document.getElementById('ilce-instagram').value.trim(),
      };

      if (editId) {
        await container.ilce.update().execute(editId, data);
        goster('ilce-alert', 'İlçe güncellendi!');
      } else {
        await container.ilce.create().execute(data);
        goster('ilce-alert', 'İlçe başarıyla eklendi!');
      }

      _formuSifirla();
      await ilceleriYukle();
      _renderListe(getIller());
      if (onKayit) onKayit();
    } catch (err) {
      goster('ilce-alert', 'Hata: ' + err.message, 'error');
    } finally {
      btn.disabled = false; btn.textContent = eski;
    }
  });

  document.getElementById('ilce-iptal-btn').addEventListener('click', _formuSifirla);
}

function _duzenle(id) {
  const ilce = _ilceler.find(i => i.id === id);
  if (!ilce) return;

  // Tab'ı ilçeye geç
  document.querySelectorAll('.admin-tab').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelector('[data-tab="ilce"]')?.classList.add('active');
  document.getElementById('tab-ilce')?.classList.add('active');

  document.getElementById('ilce-edit-id').value   = id;
  document.getElementById('ilce-ad').value        = ilce.ad || '';
  document.getElementById('ilce-harita').value    = ilce.haritaEmbed || '';
  document.getElementById('ilce-instagram').value = ilce.instagram || '';

  const durumEl = document.querySelector(`input[name="ilce-durum"][value="${ilce.durum || 'gezilmedi'}"]`);
  if (durumEl) durumEl.checked = true;

  editorDoldur(ilce.aciklama);

  _icerikFotolar = ilce.icerikFotolar ? [...ilce.icerikFotolar] : [];
  _renderIcerikFotolar();

  _previewGuncelle('story-fotograf', 'story-upload-area', 'ilce-fotograf',       ilce.fotograf);
  _previewGuncelle('kapak-fotograf', 'kapak-upload-area', 'ilce-kapak-fotograf', ilce.kapakFotograf);

  // Ülke seçimi → il filtreleme
  ilceDuzenleIlSelectDoldur(null, ilce.ilId);

  document.getElementById('ilce-kaydet-btn').textContent  = 'Değişiklikleri Kaydet';
  document.getElementById('ilce-iptal-btn').style.display = '';
  document.getElementById('ilce-form').scrollIntoView({ behavior: 'smooth' });
}

/** Dışarıdan (admin.js) veya _duzenle içinden çağrılır: ülke + il seçimini doldurur. */
export function ilceDuzenleIlSelectDoldur(ulkeId, ilId, iller) {
  // iller verilmemişse ui-il.js'in güncel listesini kullan
  const illerRef = Array.isArray(iller) && iller.length ? iller : getIller();
  const il = illerRef.find(i => i.id === ilId);
  const hedefUlkeId = ulkeId || il?.ulkeId || '';
  const ulkeEl = document.getElementById('ilce-ulke');
  if (ulkeEl && hedefUlkeId) ulkeEl.value = hedefUlkeId;
  _ilSelectDoldur(hedefUlkeId, illerRef, ilId);
}

async function _sil(id) {
  if (!confirm('Bu ilçeyi silmek istediğine emin misin?')) return;
  try {
    await container.ilce.delete().execute(id);
    await ilceleriYukle();
    goster('ilce-alert', 'İlçe silindi.');
  } catch (err) {
    goster('ilce-alert', 'Hata: ' + err.message, 'error');
  }
}

function _formuSifirla() {
  document.getElementById('ilce-form').reset();
  document.getElementById('ilce-edit-id').value          = '';
  document.getElementById('ilce-kaydet-btn').textContent  = 'İlçe Ekle';
  document.getElementById('ilce-iptal-btn').style.display = 'none';
  editorSifirla();
  _icerikFotolar = [];
  _renderIcerikFotolar();
  fotoKaldir('story-fotograf-dosya', 'story-fotograf-img', 'story-fotograf-preview', 'story-upload-area', 'ilce-fotograf');
  fotoKaldir('kapak-fotograf-dosya', 'kapak-fotograf-img', 'kapak-fotograf-preview', 'kapak-upload-area', 'ilce-kapak-fotograf');
}

function _ilSelectDoldur(ulkeId, iller, seciliIlId = '') {
  const ilEl = document.getElementById('ilce-il');
  if (!ilEl) return;
  const filtre = iller.filter(i => i.ulkeId === ulkeId);
  ilEl.innerHTML =
    '<option value="">— İl Seç —</option>' +
    filtre.map(i => `<option value="${i.id}" ${i.id === seciliIlId ? 'selected' : ''}>${i.ad}</option>`).join('');
}

function _previewGuncelle(prefix, areaId, hiddenId, url) {
  const img     = document.getElementById(`${prefix}-img`);
  const preview = document.getElementById(`${prefix}-preview`);
  const hidden  = document.getElementById(hiddenId);
  const ph      = document.getElementById(areaId)?.querySelector('.upload-placeholder');
  if (url) {
    if (img)     img.src = url;
    if (hidden)  hidden.value = url;
    if (preview) preview.style.display = '';
    if (ph)      ph.style.display = 'none';
  } else {
    if (preview) preview.style.display = 'none';
    if (ph)      ph.style.display = '';
  }
}

// ── İçerik fotoğrafları ───────────────────────────────────────────────────

function _renderIcerikFotolar() {
  const liste  = document.getElementById('icerik-foto-listesi');
  const hidden = document.getElementById('ilce-icerik-fotolar');
  if (hidden) hidden.value = JSON.stringify(_icerikFotolar);

  if (!_icerikFotolar.length) {
    liste.innerHTML = '<p style="font-size:0.82rem;color:var(--text-muted);padding:4px 0;">Henüz fotoğraf eklenmedi.</p>';
    return;
  }

  liste.innerHTML = '';
  _icerikFotolar.forEach((url, i) => {
    const item = document.createElement('div');
    item.className = 'icerik-foto-item';
    item.draggable = true;
    item.dataset.idx = i;

    const img = document.createElement('img');
    img.src = url;                   // URL string olarak atanır, HTML parse edilmez
    img.alt = `foto ${i + 1}`;
    item.appendChild(img);

    const infoDiv = document.createElement('div');
    infoDiv.className = 'icerik-foto-info';
    const etiket = document.createElement('span');
    etiket.className = 'icerik-foto-etiket';
    etiket.title = 'Kopyala';
    etiket.style.cursor = 'copy';
    etiket.textContent = `[foto:${i + 1}]`;
    etiket.addEventListener('click', () => navigator.clipboard.writeText(`[foto:${i + 1}]`));
    const altYazi = document.createElement('span');
    altYazi.style.cssText = 'font-size:0.72rem;color:var(--text-muted);';
    altYazi.textContent = 'tıkla → kopyala';
    infoDiv.appendChild(etiket);
    infoDiv.appendChild(altYazi);
    item.appendChild(infoDiv);

    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'icerik-foto-actions';

    const yukBtn = document.createElement('button');
    yukBtn.type = 'button'; yukBtn.className = 'icerik-btn';
    yukBtn.textContent = '↑'; if (i === 0) yukBtn.disabled = true;
    yukBtn.addEventListener('click', () => {
      if (i > 0) { [_icerikFotolar[i], _icerikFotolar[i - 1]] = [_icerikFotolar[i - 1], _icerikFotolar[i]]; _renderIcerikFotolar(); }
    });

    const asagiBtn = document.createElement('button');
    asagiBtn.type = 'button'; asagiBtn.className = 'icerik-btn';
    asagiBtn.textContent = '↓'; if (i === _icerikFotolar.length - 1) asagiBtn.disabled = true;
    asagiBtn.addEventListener('click', () => {
      if (i < _icerikFotolar.length - 1) { [_icerikFotolar[i], _icerikFotolar[i + 1]] = [_icerikFotolar[i + 1], _icerikFotolar[i]]; _renderIcerikFotolar(); }
    });

    const kirpBtn = document.createElement('button');
    kirpBtn.type = 'button'; kirpBtn.className = 'icerik-btn';
    kirpBtn.textContent = '✂️';
    kirpBtn.addEventListener('click', () => {
      kirpmaAc(_icerikFotolar[i], null, newUrl => { _icerikFotolar[i] = newUrl; _renderIcerikFotolar(); });
    });

    const silBtn = document.createElement('button');
    silBtn.type = 'button'; silBtn.className = 'icerik-btn icerik-btn-sil';
    silBtn.textContent = '✕';
    silBtn.addEventListener('click', () => { _icerikFotolar.splice(i, 1); _renderIcerikFotolar(); });

    actionsDiv.appendChild(yukBtn);
    actionsDiv.appendChild(asagiBtn);
    actionsDiv.appendChild(kirpBtn);
    actionsDiv.appendChild(silBtn);
    item.appendChild(actionsDiv);
    liste.appendChild(item);
  });

  _dragDropBagla(liste);
}

function _dragDropBagla(liste) {
  let dragIdx = null;
  liste.querySelectorAll('.icerik-foto-item').forEach((item, i) => {
    item.addEventListener('dragstart', () => { dragIdx = i; item.style.opacity = '0.5'; });
    item.addEventListener('dragend',   () => { item.style.opacity = '1'; dragIdx = null; });
    item.addEventListener('dragover',  e => { e.preventDefault(); item.style.background = 'var(--brown-10)'; });
    item.addEventListener('dragleave', () => { item.style.background = ''; });
    item.addEventListener('drop', e => {
      e.preventDefault();
      item.style.background = '';
      if (dragIdx === null || dragIdx === i) return;
      const [tasinan] = _icerikFotolar.splice(dragIdx, 1);
      _icerikFotolar.splice(i, 0, tasinan);
      _renderIcerikFotolar();
    });
  });
}
