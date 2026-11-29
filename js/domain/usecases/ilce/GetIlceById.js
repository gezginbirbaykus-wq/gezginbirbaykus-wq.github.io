/**
 * Use Case: GetIlceById
 * Clean Architecture - Domain Layer
 */
export class GetIlceById {
  constructor(ilceRepository) {
    this.ilceRepository = ilceRepository;
  }

  async execute(id) {
    if (!id) {
      throw new Error('İlçe ID gerekli');
    }
    return await this.ilceRepository.getById(id);
  }
}
