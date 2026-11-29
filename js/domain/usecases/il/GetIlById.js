/**
 * Use Case: GetIlById
 * Clean Architecture - Domain Layer
 */
export class GetIlById {
  constructor(ilRepository) {
    this.ilRepository = ilRepository;
  }

  async execute(id) {
    if (!id) {
      throw new Error('İl ID gerekli');
    }
    return await this.ilRepository.getById(id);
  }
}
