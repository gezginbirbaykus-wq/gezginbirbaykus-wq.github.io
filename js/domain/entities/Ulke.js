/**
 * Domain Entity: Ulke
 * Clean Architecture - Domain Layer
 */

export class Ulke {
  constructor({ id = null, ad, fotograf = null, aciklama = '', olusturuldu = null }) {
    this.id          = id;
    this.ad          = ad;
    this.fotograf    = fotograf;
    this.aciklama    = aciklama;
    this.olusturuldu = olusturuldu;

    this.validate();
  }

  validate() {
    if (!this.ad || this.ad.trim().length === 0) {
      throw new Error('Ülke adı boş olamaz');
    }
    if (this.ad.length > 100) {
      throw new Error('Ülke adı 100 karakterden uzun olamaz');
    }
  }

  static fromFirestore(docSnap) {
    const d = docSnap.data();
    return new Ulke({
      id:   docSnap.id,
      ad:   d.ad,
      fotograf:    d.fotograf    ?? null,
      aciklama:    d.aciklama    ?? '',
      olusturuldu: d.olusturuldu ?? null,
    });
  }

  toFirestore() {
    return {
      ad:       this.ad,
      fotograf: this.fotograf ?? null,
      aciklama: this.aciklama ?? '',
    };
  }
}
