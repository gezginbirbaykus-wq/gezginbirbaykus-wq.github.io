/**
 * utils/url.js — Güvenli URL yardımcıları
 */

/**
 * Yalnızca https:// URL'lerine izin ver.
 * DOMPurify HTML temizleyicidir, URL için yanlış araç.
 */
export function guvenliUrl(url) {
  if (!url) return '';
  try {
    const u = new URL(url);
    return u.protocol === 'https:' ? url : '';
  } catch {
    return '';
  }
}
