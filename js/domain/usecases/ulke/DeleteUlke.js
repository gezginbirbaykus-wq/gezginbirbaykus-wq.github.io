/**
 * Use Case: DeleteUlke
 * Clean Architecture - Domain Layer
 *
 * Business Rule: Ülkeye bağlı iller varsa silinmez
 */
export class DeleteUlke {
  constructor(ulkeRepository, ilRepository) {
    this.ulkeRepository = ulkeRepository;
    this.ilRepository   = ilRepository;
  }

  async execute(id) {
    if (!id) {
      throw new Error('Ülke ID gerekli');
    }

    const ulke = await this.ulkeRepository.getById(id);
    if (!ulke) {
      throw new Error('Ülke bulunamadı');
    }

    // Business rule: bağlı il varsa silme
    const iller = await this.ilRepository.getByUlkeId(id);
    if (iller.length > 0) {
      throw new Error(`Bu ülkeye bağlı ${iller.length} il var. Önce illeri silmelisiniz.`);
    }

    await this.ulkeRepository.delete(id);
  }
}
