/**
 * Use Case: UpdateUlke
 * Clean Architecture - Domain Layer
 *
 * Kısmi güncellemeyi destekler: gelen alanlar mevcut kayıtla birleştirilir.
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

    // Entity validation
    const ulke = new Ulke({ ...birlesik, id });

    await this.ulkeRepository.update(id, ulke);
  }
}
