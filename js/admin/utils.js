/**
 * admin/utils.js — Ortak yardımcı fonksiyonlar
 */

/**
 * Alert kutusu göster, 4 saniye sonra temizler.
 * Mesaj textContent ile yazılır — XSS'e karşı güvenli.
 * @param {string} alertId
 * @param {string} mesaj
 * @param {'success'|'error'} tip
 */
export function goster(alertId, mesaj, tip = 'success') {
  const el = document.getElementById(alertId);
  if (!el) return;

  const div = document.createElement('div');
  div.className = `alert alert-${tip}`;
  div.textContent = mesaj;   // innerHTML değil — raw HTML enjeksiyonunu engeller

  el.innerHTML = '';
  el.appendChild(div);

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
