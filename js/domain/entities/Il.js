/**
 * Domain Entity: Il
 * Clean Architecture - Domain Layer
 */

export class Il {
  constructor({ 
    id = null, 
    ad, 
    ulkeId, 
    plaka = null, 
    fotograf = null, 
    kapakFotograf = null,
    olusturuldu = null 
  }) {
    this.id = id;
    this.ad = ad;
    this.ulkeId = ulkeId;
    this.plaka = plaka === null || plaka === '' || plaka === undefined
      ? null
      : (isNaN(Number(plaka)) ? plaka : Number(plaka));
    this.fotograf = fotograf;
    this.kapakFotograf = kapakFotograf;
    this.olusturuldu = olusturuldu;
    
    this.validate();
  }

  validate() {
    if (!this.ad || this.ad.trim().length === 0) {
      throw new Error('İl adı boş olamaz');
    }
    if (!this.ulkeId) {
      throw new Error('İl bir ülkeye bağlı olmalıdır');
    }
    if (this.plaka && isNaN(Number(this.plaka)) && !/^[A-Z]{1,3}-\d+$/.test(String(this.plaka).toUpperCase())) {
      throw new Error('Plaka kodu geçersiz');
    }
    if (this.plaka !== null && Number(this.plaka) === 0) {
      throw new Error('Plaka kodu geçersiz');
    }
  }

  static fromFirestore(docSnap) {
    const d = docSnap.data();
    return new Il({
      id:           docSnap.id,
      ad:           d.ad,
      ulkeId:       d.ulkeId,
      plaka:        d.plaka        ?? null,
      fotograf:     d.fotograf     ?? null,
      kapakFotograf: d.kapakFotograf ?? null,
      olusturuldu:  d.olusturuldu  ?? null,
    });
  }

  toFirestore() {
    const data = {
      ad: this.ad,
      ulkeId: this.ulkeId,
      plaka: this.plaka,
      fotograf: this.fotograf,
      kapakFotograf: this.kapakFotograf
    };
    if (this.olusturuldu) {
      data.olusturuldu = this.olusturuldu;
    }
    return data;
  }
}
