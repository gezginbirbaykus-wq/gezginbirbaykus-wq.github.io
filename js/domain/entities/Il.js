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
      : String(plaka).trim(); // string olarak sakla, "06" → "06"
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
    // Plaka: "06", "34", "BG-01" gibi formatlar geçerli
    if (this.plaka !== null && this.plaka.trim() === '') {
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
