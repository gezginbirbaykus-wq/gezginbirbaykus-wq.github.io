/**
 * Use Case: UpdateUlke
 * Clean Architecture - Domain Layer
 *
 * Business Rules:
 *   - Ülke adı başka bir ülkeye ait olamaz (duplicate)
 *   - Kısmi güncelleme desteklenir (mevcut veriyle birleştirme)
 */

import { Ulke } from '../../entities/Ulke.js';

const GUNCELLENEBILIR_ALANLAR = ['ad', 'fotograf', 'aciklama'];

export class UpdateUlke {
  constructor(ulkeRepository) {
    this.ulkeRepository = ulkeRepository;
  }

  async execute(id, data) {
    if (!id) {
      throw new Error('Ülke ID gerekli');
    }

    // Mevcut kaydı çek
    const existing = await this.ulkeRepository.getById(id);
    if (!existing) {
      throw new Error('Ülke bulunamadı');
    }

    // Tanımlı alanları birleştir
    const birlesik = { ad: existing.ad, fotograf: existing.fotograf, aciklama: existing.aciklama };
    Object.entries(data || {}).forEach(([k, v]) => {
      if (GUNCELLENEBILIR_ALANLAR.includes(k) && v !== undefined) {
        birlesik[k] = v;
      }
    });

    // Business rule: ad başka ülkeye mi ait?
    if (birlesik.ad !== existing.ad) {
      const cakisan = await this.ulkeRepository.getByAd(birlesik.ad);
      if (cakisan && cakisan.id !== id) {
        throw new Error(`"${birlesik.ad}" adında bir ülke zaten var`);
      }
    }

    // Entity validation
    const ulke = new Ulke({ ...birlesik, id });

    await this.ulkeRepository.update(id, ulke);
  }
}
