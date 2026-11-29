/**
 * Repository Interface: IUlkeRepository
 * Clean Architecture - Domain Layer
 * 
 * Repository contract (interface) tanımlar.
 * Implementasyon detaylarından bağımsızdır (Dependency Inversion Principle)
 */

export class IUlkeRepository {
  /**
   * @returns {Promise<Ulke[]>}
   */
  async getAll() {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} id
   * @returns {Promise<Ulke|null>}
   */
  async getById(id) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {Ulke} ulke
   * @returns {Promise<string>} Created document ID
   */
  async create(ulke) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} id
   * @param {Ulke} ulke
   * @returns {Promise<void>}
   */
  async update(id, ulke) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} id
   * @returns {Promise<void>}
   */
  async delete(id) {
    throw new Error('Method not implemented');
  }
}
