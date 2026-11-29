/**
 * Use Case: GetHaritaEslesme
 * Clean Architecture - Domain Layer
 */

export class GetHaritaEslesme {
  constructor(haritaRepository) {
    this.haritaRepository = haritaRepository;
  }

  async execute(ulke = 'TR') {
    if (!['TR', 'SRB'].includes(ulke)) {
      throw new Error('Geçersiz ülke kodu. TR veya SRB olmalı');
    }
    return await this.haritaRepository.getByUlke(ulke);
  }
}
