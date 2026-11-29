/**
 * Use Case: DeleteIlce
 * Clean Architecture - Domain Layer
 */
export class DeleteIlce {
  constructor(ilceRepository) {
    this.ilceRepository = ilceRepository;
  }

  async execute(id) {
    if (!id) {
      throw new Error('İlçe ID gerekli');
    }

    const ilce = await this.ilceRepository.getById(id);
    if (!ilce) {
      throw new Error('İlçe bulunamadı');
    }

    await this.ilceRepository.delete(id);
  }
}
