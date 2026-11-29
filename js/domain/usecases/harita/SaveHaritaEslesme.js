/**
 * Use Case: SaveHaritaEslesme
 * Clean Architecture - Domain Layer
 *
 * ilceId opsiyoneldir — sadece puan/ad kaydı da geçerlidir.
 * Zorunlu: svgId (harita feature index)
 */

import { HaritaEslesme } from '../../entities/HaritaEslesme.js';

export class SaveHaritaEslesme {
  constructor(haritaRepository, ilceRepository) {
    this.haritaRepository = haritaRepository;
    this.ilceRepository   = ilceRepository;
  }

  async execute(docId, data) {
    // Business rule: ilceId verilmişse var mı kontrol et
    if (data.ilceId) {
      const ilce = await this.ilceRepository.getById(data.ilceId);
      if (!ilce) {
        throw new Error('Seçilen ilçe bulunamadı');
      }
    }

    // Entity oluştur (validation entity içinde)
    const eslesme = new HaritaEslesme(data);

    return await this.haritaRepository.save(docId, eslesme);
  }
}
