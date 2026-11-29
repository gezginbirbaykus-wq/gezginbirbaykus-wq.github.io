/**
 * Domain Entity: Ilce
 * Clean Architecture - Domain Layer
 *
 * Tüm ilçe alanlarını taşır; validation burada yaşar.
 */

export class Ilce {
  constructor({
    id            = null,
    ad,
    ilId,
    fotograf      = null,
    kapakFotograf = null,
    puan          = 0,
    durum         = 'gezilmedi',
    aciklama      = '',
    icerikFotolar = [],
    haritaEmbed   = '',
    instagram     = '',
    olusturuldu   = null,
  }) {
    this.id            = id;
    this.ad            = ad;
    this.ilId          = ilId;
    this.fotograf      = fotograf;
    this.kapakFotograf = kapakFotograf;
    this.puan          = Number(puan) || 0;
    this.durum         = durum;
    this.aciklama      = aciklama;
    this.icerikFotolar = Array.isArray(icerikFotolar) ? icerikFotolar : [];
    this.haritaEmbed   = haritaEmbed;
    this.instagram     = instagram;
    this.olusturuldu   = olusturuldu;

    this.validate();
  }

  validate() {
    if (!this.ad || this.ad.trim().length === 0) {
      throw new Error('İlçe adı boş olamaz');
    }
    if (!this.ilId) {
      throw new Error('İlçe bir ile bağlı olmalıdır');
    }
    if (this.puan < 0 || this.puan > 5) {
      throw new Error('Puan 0-5 arasında olmalıdır');
    }
  }

  static fromFirestore(docSnap) {
    const d = docSnap.data();
    // Eski kayıtlarda puan yoksa durumdan türet
    let puan = d.puan;
    if (puan === undefined || puan === null) {
      puan = d.durum === 'gezildi' ? 5
           : d.durum === 'kismen'  ? 3
           : d.durum === 'gecildi' ? 1
           : 0;
    }
    return new Ilce({
      id:             docSnap.id,
      ad:             d.ad,
      ilId:           d.ilId,
      fotograf:       d.fotograf      ?? null,
      kapakFotograf:  d.kapakFotograf ?? null,
      puan,
      durum:          d.durum         ?? 'gezilmedi',
      aciklama:       d.aciklama      ?? '',
      icerikFotolar:  Array.isArray(d.icerikFotolar) ? d.icerikFotolar : [],
      haritaEmbed:    d.haritaEmbed   ?? '',
      instagram:      d.instagram     ?? '',
      olusturuldu:    d.olusturuldu   ?? null,
    });
  }

  toFirestore() {
    const data = {
      ad:            this.ad,
      ilId:          this.ilId,
      fotograf:      this.fotograf      ?? null,
      kapakFotograf: this.kapakFotograf ?? null,
      puan:          this.puan,
      durum:         this.durum,
      aciklama:      this.aciklama      ?? '',
      icerikFotolar: this.icerikFotolar ?? [],
      haritaEmbed:   this.haritaEmbed   ?? '',
      instagram:     this.instagram     ?? '',
    };
    return data;
  }
}
