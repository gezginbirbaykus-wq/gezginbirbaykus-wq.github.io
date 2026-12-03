/**
 * utils/renk.js — Puan renk eşleştirmesi
 * Harita ve admin listesi paylaşır.
 */

export const PUAN_RENK = {
  5: '#1a7a3a',
  4: '#4CAF50',
  3: '#8BC34A',
  2: '#FFC107',
  1: '#FF7043',
  0: '#d8d4ce',
};

export function puanRenk(p) {
  return PUAN_RENK[p] ?? PUAN_RENK[0];
}
