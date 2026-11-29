/**
 * Use Case: DeleteIlce
 * Clean Architecture - Domain Layer
 *
 * Business Rule: İlçe silinirken ona bağlı harita eşleşme
 * kayıtları da temizlenir (orphan kayıt kalmaz).
 */
export class DeleteIlce {
  constructor(ilceRepository, haritaRepository) {
    this.ilceRepository   = ilceRepository;
    this.haritaRepository = haritaRepository;
  }

  async execute(id) {
    if (!id) {
      throw new Error('İlçe ID gerekli');
    }

    const ilce = await this.ilceRepository.getById(id);
    if (!ilce) {
      throw new Error('İlçe bulunamadı');
    }

    // Harita eşleşmelerini temizle (TR + SRB)
    await this.haritaRepository.removeByIlceId(id);

    await this.ilceRepository.delete(id);
  }
}
