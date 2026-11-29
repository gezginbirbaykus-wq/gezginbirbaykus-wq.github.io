/**
 * Use Case: CreateIl
 * Clean Architecture - Domain Layer
 */
import { Il } from '../../entities/Il.js';

export class CreateIl {
  constructor(ilRepository, ulkeRepository) {
    this.ilRepository   = ilRepository;
    this.ulkeRepository = ulkeRepository;
  }

  async execute(data) {
    // Business rule: Ülke var mı kontrol et
    const ulke = await this.ulkeRepository.getById(data.ulkeId);
    if (!ulke) {
      throw new Error('Seçilen ülke bulunamadı');
    }

    // Entity validation
    const il = new Il(data);
    return await this.ilRepository.create(il);
  }
}
