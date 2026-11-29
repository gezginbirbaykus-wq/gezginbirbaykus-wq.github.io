/**
 * admin/utils.js — Ortak yardımcı fonksiyonlar
 */

/**
 * Alert kutusu göster, 4 saniye sonra temizler.
 * @param {string} alertId
 * @param {string} mesaj
 * @param {'success'|'error'} tip
 */
export function goster(alertId, mesaj, tip = 'success') {
  const el = document.getElementById(alertId);
  if (!el) return;
  el.innerHTML = `<div class="alert alert-${tip}">${mesaj}</div>`;
  setTimeout(() => { el.innerHTML = ''; }, 4000);
}

/** Normalize: Türkçe karakterleri ASCII'ye çevirir, küçük harfe alır. */
export function normalizeAd(ad) {
  return (ad || '')
    .toLowerCase()
    .replace(/\s*\(.*?\)\s*/g, '')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ş/g, 's')
    .replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ü/g, 'u')
    .trim();
}
