/**
 * Repository Interface: IHaritaRepository
 * Clean Architecture - Domain Layer
 */

export class IHaritaRepository {
  /**
   * @param {string} ulke - 'TR' veya 'SRB'
   * @returns {Promise<HaritaEslesme[]>}
   */
  async getByUlke(ulke) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string|null} docId - Mevcut doc ID (güncelleme için)
   * @param {HaritaEslesme} eslesme
   * @returns {Promise<string>} Document ID
   */
  async save(docId, eslesme) {
    throw new Error('Method not implemented');
  }
}
