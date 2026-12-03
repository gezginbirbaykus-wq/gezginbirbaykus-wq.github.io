/**
 * admin/upload.js — Cloudinary yükleme + Cropper.js kırpma yönetimi
 *
 * Dışarıdan bağımlılık: window.Cropper (CDN'den yüklenen Cropper.js)
 */

const CLOUD_NAME    = 'qfrnbu9y';
const UPLOAD_PRESET = 'z01gkjtv';
const MAX_BOYUT     = 5 * 1024 * 1024; // 5MB
const IZIN_FORMAT   = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

// ── Cloudinary ────────────────────────────────────────────────────────────

export async function cloudinaryYukle(dosya) {
  if (dosya.size > MAX_BOYUT) throw new Error('Dosya 5MB\'dan büyük olamaz');
  if (!IZIN_FORMAT.includes(dosya.type)) throw new Error('Sadece JPG, PNG, WebP yüklenebilir');

  const form = new FormData();
  form.append('file', dosya);
  form.append('upload_preset', UPLOAD_PRESET);
  form.append('folder', 'gezginbirbaykus');

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) throw new Error('Fotoğraf yüklenemedi');
  return (await res.json()).secure_url;
}

// ── Kırpma Editörü ────────────────────────────────────────────────────────

let cropperInst       = null;
let _kirpmaCallback   = null;
let _iptalCallback    = null;

/** Upload alanı (dosya seçimi) + preview yönetimi.
 *  @param {string} inputId   - <input type="file"> id
 *  @param {string} imgId     - preview <img> id
 *  @param {string} previewId - preview wrapper id
 *  @param {string} areaId    - upload-area id (placeholder'ı gizlemek için)
 *  @param {string} hiddenId  - Cloudinary URL'ini tutan <input type="hidden"> id
 *  @param {number|null} oran - Kırpma oranı (1, 16/9, vb.) — null = serbest
 */
export function uploadAlaniBagla(inputId, imgId, previewId, areaId, hiddenId, oran = null) {
  const input = document.getElementById(inputId);
  if (!input) return;

  input.addEventListener('change', () => {
    const dosya = input.files[0];
    if (!dosya) return;

    // Erken boyut/format kontrolü — kırpma ekranından önce
    if (dosya.size > MAX_BOYUT) { alert('Dosya 5MB\'dan büyük olamaz'); input.value = ''; return; }
    if (!IZIN_FORMAT.includes(dosya.type)) { alert('Sadece JPG, PNG, WebP yüklenebilir'); input.value = ''; return; }

    const reader = new FileReader();
    reader.onerror = () => { alert('Dosya okunamadı'); input.value = ''; };
    reader.onload = ev => {
      kirpmaAc(ev.target.result, oran, async url => {
        document.getElementById(hiddenId).value  = url;
        document.getElementById(imgId).src       = url;
        document.getElementById(previewId).style.display = '';
        document.getElementById(areaId).querySelector('.upload-placeholder').style.display = 'none';
      });
    };
    reader.readAsDataURL(dosya);
  });
}

/** Fotoğrafı upload alanından kaldır. */
export function fotoKaldir(inputId, imgId, previewId, areaId, hiddenId) {
  const input   = document.getElementById(inputId);
  const hidden  = document.getElementById(hiddenId);
  const img     = document.getElementById(imgId);
  const preview = document.getElementById(previewId);
  const ph      = document.getElementById(areaId)?.querySelector('.upload-placeholder');

  if (input)   input.value  = '';
  if (hidden)  hidden.value = '';
  if (img)     img.src      = '';
  if (preview) preview.style.display = 'none';
  if (ph)      ph.style.display = '';
}

/** Mevcut URL'li bir fotoğrafı kırpma editöründe aç ve yeniden yükle.
 *  @param {string}   src       - mevcut resim URL veya dataURL
 *  @param {number|null} oran   - kırpma oranı
 *  @param {string}   hiddenId - sonuç URL'inin yazılacağı hidden input
 *  @param {string}   imgId    - önizleme img
 */
export function yenidenKirp(src, oran, hiddenId, imgId) {
  kirpmaAc(src, oran, async url => {
    document.getElementById(hiddenId).value = url;
    document.getElementById(imgId).src = url;
  });
}

/**
 * Birden fazla içerik fotoğrafı yükle (sıralı, her biri için kırpma).
 * @param {File[]}       dosyalar
 * @param {string[]}     mevcut     - mevcut URL dizisi (mutasyonlu)
 * @param {function}     onGuncelle - dizide değişiklik olduğunda çağrılır
 */
export async function icerikFotoYukle(dosyalar, mevcut, onGuncelle) {
  for (const dosya of dosyalar) {
    await new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = async ev => {
        await kirpmaAcVeBekle(ev.target.result, null, async url => {
          mevcut.push(url);
          onGuncelle([...mevcut]);
        }, resolve);
      };
      reader.onerror = () => resolve(); // hata olursa döngü takılmasın
      reader.readAsDataURL(dosya);
    });
  }
}

// ── Dahili kırpma fonksiyonları ───────────────────────────────────────────

function kirpmaAcVeBekle(src, oran, onUygula, onBitti) {
  _kirpmaCallback = async url => { await onUygula(url); onBitti(); };
  _iptalCallback  = () => onBitti();
  _kirpmaGoster(src, oran);
}

export function kirpmaAc(src, oran, callback) {
  _kirpmaCallback  = callback;
  _iptalCallback   = null;
  _kirpmaGoster(src, oran);
}

function _kirpmaGoster(src, oran) {
  const modal = document.getElementById('kirpma-modal');
  const img   = document.getElementById('kirpma-img');
  if (!modal || !img) return;

  modal.style.display = 'flex';
  if (cropperInst) { cropperInst.destroy(); cropperInst = null; }

  img.src = src;
  _oranBtnGuncelle(oran);

  img.onload = () => {
    cropperInst = new Cropper(img, {
      viewMode:    1,
      autoCropArea: 1,
      aspectRatio: oran ?? NaN,
      movable:     true,
      zoomable:    true,
      rotatable:   true,
      scalable:    true,
      responsive:  true,
    });
    // HTML'deki inline onclick'ler (döndür/çevir) erişebilsin
    window._cropperInst = cropperInst;
  };
}

function _oranBtnGuncelle(hedefOran) {
  document.querySelectorAll('.kirpma-oran-btn[data-oran]').forEach(btn => {
    btn.classList.remove('active');
    const bOran = _btnOran(btn.dataset.oran);
    if ((hedefOran == null && isNaN(bOran)) || bOran === hedefOran) {
      btn.classList.add('active');
    }
  });
}

function _btnOran(str) {
  if (str === 'serbest') return NaN;
  if (str === '1')       return 1;
  if (str === '16:9')    return 16 / 9;
  if (str === '4:3')     return 4 / 3;
  if (str === '9:16')    return 9 / 16;
  return NaN;
}

// Bu fonksiyonlar HTML onclick'lerinden çağrılır (admin.html inline onclick kaldırılamadı
// çünkü Cropper.js event'leri DOM bağlantısı gerektirir — bunlar global kalır)
export function kirpmaKapat() {
  document.getElementById('kirpma-modal').style.display = 'none';
  if (cropperInst) { cropperInst.destroy(); cropperInst = null; }
  if (_iptalCallback) _iptalCallback();
  _kirpmaCallback = null;
  _iptalCallback  = null;
}

export function kirpmaOranSec(btn, oran) {
  document.querySelectorAll('.kirpma-oran-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  if (cropperInst) cropperInst.setAspectRatio(isNaN(oran) ? NaN : oran);
}

export async function kirpmaUygula() {
  if (!cropperInst) return;
  const applyBtn = document.getElementById('kirpma-uygula-btn');
  applyBtn.disabled = true;
  applyBtn.textContent = 'Yükleniyor...';
  try {
    const canvas = cropperInst.getCroppedCanvas({ maxWidth: 2400, maxHeight: 2400 });
    const blob   = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.92));
    const dosya  = new File([blob], 'kirpilmis.jpg', { type: 'image/jpeg' });
    const url    = await cloudinaryYukle(dosya);
    const cb = _kirpmaCallback; // callback'i önce sakla
    kirpmaKapat();              // sonra kapat (null yapar)
    if (cb) await cb(url);      // saklanan callback'i çağır
  } catch (err) {
    alert('Hata: ' + err.message);
  } finally {
    applyBtn.disabled = false;
    applyBtn.textContent = '✓ Uygula ve Yükle';
  }
}
