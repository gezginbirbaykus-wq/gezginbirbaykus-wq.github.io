/**
 * Use Case: UpdateIl
 * Clean Architecture - Domain Layer
 *
 * Kısmi güncellemeyi destekler: gelen alanlar mevcut kayıtla birleştirilir.
 */

import { Il } from '../../entities/Il.js';

const GUNCELLENEBILIR_ALANLAR = ['ad', 'ulkeId', 'plaka', 'fotograf', 'kapakFotograf'];

export class UpdateIl {
  constructor(ilRepository, ulkeRepository) {
    this.ilRepository   = ilRepository;
    this.ulkeRepository = ulkeRepository;
  }

  async execute(id, data) {
    if (!id) {
      throw new Error('İl ID gerekli');
    }

    // Mevcut kaydı çek
    const existing = await this.ilRepository.getById(id);
    if (!existing) {
      throw new Error('İl bulunamadı');
    }

    // Tanımlı alanları birleştir
    const birlesik = {};
    GUNCELLENEBILIR_ALANLAR.forEach(k => { birlesik[k] = existing[k]; });
    Object.entries(data || {}).forEach(([k, v]) => {
      if (GUNCELLENEBILIR_ALANLAR.includes(k) && v !== undefined) {
        birlesik[k] = v;
      }
    });

    // Business rule: Ülke var mı kontrol et
    if (birlesik.ulkeId) {
      const ulke = await this.ulkeRepository.getById(birlesik.ulkeId);
      if (!ulke) {
        throw new Error('Seçilen ülke bulunamadı');
      }
    }

    // Entity validation
    const il = new Il({ ...birlesik, id });

    await this.ilRepository.update(id, il);
  }
}
