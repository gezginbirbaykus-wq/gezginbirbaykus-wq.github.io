/**
 * Use Case: GetAllUlkeler
 * Clean Architecture - Domain Layer
 *
 * Single Responsibility: Sadece tüm ülkeleri almak
 */
export class GetAllUlkeler {
  constructor(ulkeRepository) {
    this.ulkeRepository = ulkeRepository;
  }

  async execute() {
    return await this.ulkeRepository.getAll();
  }
}
