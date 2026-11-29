/**
 * Repository Interface: IIlceRepository
 * Clean Architecture - Domain Layer
 */

export class IIlceRepository {
  /**
   * @returns {Promise<Ilce[]>}
   */
  async getAll() {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} id
   * @returns {Promise<Ilce|null>}
   */
  async getById(id) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} ilId
   * @returns {Promise<Ilce[]>}
   */
  async getByIlId(ilId) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {Ilce} ilce
   * @returns {Promise<string>}
   */
  async create(ilce) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} id
   * @param {Ilce} ilce
   * @returns {Promise<void>}
   */
  async update(id, ilce) {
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
