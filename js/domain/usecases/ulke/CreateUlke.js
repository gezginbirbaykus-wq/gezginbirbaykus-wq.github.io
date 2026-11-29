/**
 * Use Case: CreateUlke
 * Clean Architecture - Domain Layer
 *
 * Business Rules:
 *   - Ülke adı boş olamaz, 100 karakteri geçemez (entity)
 *   - Aynı adda ülke tekrar eklenemez
 */
import { Ulke } from '../../entities/Ulke.js';

export class CreateUlke {
  constructor(ulkeRepository) {
    this.ulkeRepository = ulkeRepository;
  }

  async execute(data) {
    // Entity validation (ad, uzunluk)
    const ulke = new Ulke(data);

    // Business rule: duplicate ad kontrolü
    const mevcut = await this.ulkeRepository.getByAd(ulke.ad);
    if (mevcut) {
      throw new Error(`"${ulke.ad}" adında bir ülke zaten var`);
    }

    return await this.ulkeRepository.create(ulke);
  }
}
