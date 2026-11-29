/**
 * Use Case: GetAllIller
 * Clean Architecture - Domain Layer
 */

export class GetAllIller {
  constructor(ilRepository) {
    this.ilRepository = ilRepository;
  }

  async execute() {
    return await this.ilRepository.getAll();
  }
}
