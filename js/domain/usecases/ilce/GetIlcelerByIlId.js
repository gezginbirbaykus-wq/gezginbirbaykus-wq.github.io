/**
 * Use Case: GetIlcelerByIlId
 * Clean Architecture - Domain Layer
 */
export class GetIlcelerByIlId {
  constructor(ilceRepository) {
    this.ilceRepository = ilceRepository;
  }

  async execute(ilId) {
    if (!ilId) {
      throw new Error('İl ID gerekli');
    }
    return await this.ilceRepository.getByIlId(ilId);
  }
}
