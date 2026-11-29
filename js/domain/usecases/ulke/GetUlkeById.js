/**
 * Use Case: GetUlkeById
 * Clean Architecture - Domain Layer
 */
export class GetUlkeById {
  constructor(ulkeRepository) {
    this.ulkeRepository = ulkeRepository;
  }

  async execute(id) {
    if (!id) {
      throw new Error('Ülke ID gerekli');
    }
    return await this.ulkeRepository.getById(id);
  }
}
