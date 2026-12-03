/**
 * Domain Entity: Ulke
 * Clean Architecture - Domain Layer
 */

export class Ulke {
  constructor({ id = null, ad, fotograf = null, aciklama = '', kod = null, olusturuldu = null }) {
    this.id          = id;
    this.ad          = ad;
    this.fotograf    = fotograf;
    this.aciklama    = aciklama;
    this.kod         = kod || null;  // 'TR', 'SRB' gibi ülke kodu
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
      kod:         d.kod         ?? null,
      olusturuldu: d.olusturuldu ?? null,
    });
  }

  toFirestore() {
    const data = {
      ad:       this.ad,
      fotograf: this.fotograf ?? null,
      aciklama: this.aciklama ?? '',
    };
    if (this.kod)         data.kod         = this.kod;
    if (this.olusturuldu) data.olusturuldu  = this.olusturuldu;
    return data;
  }
}
