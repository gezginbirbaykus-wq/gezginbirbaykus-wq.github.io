/**
 * Use Case: DeleteIl
 * Clean Architecture - Domain Layer
 *
 * Business Rule: İle bağlı ilçeler varsa silinmez
 */
export class DeleteIl {
  constructor(ilRepository, ilceRepository) {
    this.ilRepository   = ilRepository;
    this.ilceRepository = ilceRepository;
  }

  async execute(id) {
    if (!id) {
      throw new Error('İl ID gerekli');
    }

    const il = await this.ilRepository.getById(id);
    if (!il) {
      throw new Error('İl bulunamadı');
    }

    // Business rule: bağlı ilçe varsa silme
    const ilceler = await this.ilceRepository.getByIlId(id);
    if (ilceler.length > 0) {
      throw new Error(`Bu ile bağlı ${ilceler.length} ilçe var. Önce ilçeleri silmelisiniz.`);
    }

    await this.ilRepository.delete(id);
  }
}
