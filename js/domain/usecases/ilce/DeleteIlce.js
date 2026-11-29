/**
 * Use Case: DeleteIlce
 * Clean Architecture - Domain Layer
 *
 * Sıra önemli: önce ilçe silinir, sonra orphan harita kayıtları temizlenir.
 * İlçe silinemezse harita kayıtları dokunulmadan kalır.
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

    // Önce ilçeyi sil — başarısız olursa harita kayıtları bozulmaz
    await this.ilceRepository.delete(id);

    // Sonra orphan harita eşleşmelerini temizle (hata olursa loglayıp devam et)
    try {
      await this.haritaRepository.removeByIlceId(id);
    } catch (err) {
      console.warn('Harita orphan temizliği başarısız (ilçe silindi):', err.message);
    }
  }
}
