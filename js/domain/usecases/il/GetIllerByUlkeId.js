/**
 * Use Case: GetIllerByUlkeId
 * Clean Architecture - Domain Layer
 */
export class GetIllerByUlkeId {
  constructor(ilRepository) {
    this.ilRepository = ilRepository;
  }

  async execute(ulkeId) {
    if (!ulkeId) {
      throw new Error('Ülke ID gerekli');
    }
    return await this.ilRepository.getByUlkeId(ulkeId);
  }
}
