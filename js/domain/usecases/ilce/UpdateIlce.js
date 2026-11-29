/**
 * Use Case: UpdateIlce
 * Clean Architecture - Domain Layer
 *
 * Kısmi güncellemeyi destekler: gelen alanlar mevcut kayıtla birleştirilir
 * (ör. harita admini yalnızca puan günceller).
 */

import { Ilce } from '../../entities/Ilce.js';

const GUNCELLENEBILIR_ALANLAR = [
  'ad', 'ilId', 'fotograf', 'kapakFotograf', 'puan', 'durum',
  'aciklama', 'icerikFotolar', 'haritaEmbed', 'instagram',
];

export class UpdateIlce {
  constructor(ilceRepository, ilRepository) {
    this.ilceRepository = ilceRepository;
    this.ilRepository   = ilRepository;
  }

  async execute(id, data) {
    if (!id) {
      throw new Error('İlçe ID gerekli');
    }

    // Mevcut kaydı çek
    const existing = await this.ilceRepository.getById(id);
    if (!existing) {
      throw new Error('İlçe bulunamadı');
    }

    // Sadece tanımlı alanları birleştir
    const birlesik = {};
    GUNCELLENEBILIR_ALANLAR.forEach(k => {
      birlesik[k] = existing[k];
    });
    Object.entries(data || {}).forEach(([k, v]) => {
      if (GUNCELLENEBILIR_ALANLAR.includes(k) && v !== undefined) {
        birlesik[k] = v;
      }
    });

    // Business rule: İl var mı kontrol et
    if (birlesik.ilId) {
      const il = await this.ilRepository.getById(birlesik.ilId);
      if (!il) {
        throw new Error('Seçilen il bulunamadı');
      }
    }

    // Entity validation
    const ilce = new Ilce({ ...birlesik, id });

    await this.ilceRepository.update(id, ilce);
  }
}
