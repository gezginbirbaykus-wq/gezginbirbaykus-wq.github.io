/**
 * Use Case: CreateIlce
 * Clean Architecture - Domain Layer
 */
import { Ilce } from '../../entities/Ilce.js';

export class CreateIlce {
  constructor(ilceRepository, ilRepository) {
    this.ilceRepository = ilceRepository;
    this.ilRepository   = ilRepository;
  }

  async execute(data) {
    // Business rule: İl var mı kontrol et
    const il = await this.ilRepository.getById(data.ilId);
    if (!il) {
      throw new Error('Seçilen il bulunamadı');
    }

    // Entity validation
    const ilce = new Ilce(data);
    return await this.ilceRepository.create(ilce);
  }
}
