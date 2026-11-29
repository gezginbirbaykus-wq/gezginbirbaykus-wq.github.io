/**
 * Use Case: CreateUlke
 * Clean Architecture - Domain Layer
 */
import { Ulke } from '../../entities/Ulke.js';

export class CreateUlke {
  constructor(ulkeRepository) {
    this.ulkeRepository = ulkeRepository;
  }

  async execute(data) {
    // Entity validation (Ulke constructor içinde)
    const ulke = new Ulke(data);
    return await this.ulkeRepository.create(ulke);
  }
}
