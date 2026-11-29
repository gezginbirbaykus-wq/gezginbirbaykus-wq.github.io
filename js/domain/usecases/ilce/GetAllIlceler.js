/**
 * Use Case: GetAllIlceler
 * Clean Architecture - Domain Layer
 */

export class GetAllIlceler {
  constructor(ilceRepository) {
    this.ilceRepository = ilceRepository;
  }

  async execute() {
    return await this.ilceRepository.getAll();
  }
}
