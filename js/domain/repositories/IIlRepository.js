/**
 * Repository Interface: IIlRepository
 * Clean Architecture - Domain Layer
 */

export class IIlRepository {
  /**
   * @returns {Promise<Il[]>}
   */
  async getAll() {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} id
   * @returns {Promise<Il|null>}
   */
  async getById(id) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} ulkeId
   * @returns {Promise<Il[]>}
   */
  async getByUlkeId(ulkeId) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {Il} il
   * @returns {Promise<string>}
   */
  async create(il) {
    throw new Error('Method not implemented');
  }

  /**
   * @param {string} id
   * @param {Il} il
   * @returns {Promise<void>}
   */
  async update(id, il) {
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
