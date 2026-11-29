/**
 * Domain Entity: HaritaEslesme
 * Clean Architecture - Domain Layer
 *
 * SVG/GeoJSON harita bölgelerinin ilçelerle (ve puan bilgisiyle) eşleşmesi.
 * ilceId opsiyoneldir — sadece puan + topoAd bilgisi olan kayıtlar da geçerlidir.
 */

export class HaritaEslesme {
  constructor({
    docId     = null,
    svgId     = null,     // GeoJSON feature index (string)
    shapeId   = null,     // svgId ile aynı anlam; eski alan adı uyumu
    ilceId    = null,     // opsiyonel: Firestore ilçe doc id
    ulke      = 'TR',
    topoAd    = '',       // haritadan okunan ilçe adı
    topoIl    = '',       // haritadan okunan il adı (TR)
    topoOkrug = '',       // haritadan okunan okrug adı (SRB)
    puan      = 0,
  }) {
    // svgId ve shapeId birbirinin alternatifi; hangisi varsa onu kullan
    this.docId     = docId;
    this.svgId     = svgId ?? shapeId;    // normalize: her zaman svgId
    this.shapeId   = this.svgId;          // backward compat
    this.ilceId    = ilceId || null;
    this.ulke      = ulke;
    this.topoAd    = topoAd;
    this.topoIl    = topoIl;
    this.topoOkrug = topoOkrug;
    this.puan      = Number(puan) || 0;

    this.validate();
  }

  validate() {
    if (this.svgId === null || this.svgId === undefined || String(this.svgId).trim() === '') {
      throw new Error('Shape/SVG ID boş olamaz');
    }
    if (this.puan < 0 || this.puan > 5) {
      throw new Error('Puan 0-5 arasında olmalıdır');
    }
    // ilceId artık zorunlu değil
  }

  static fromFirestore(docSnap, varsayilanUlke = 'TR') {
    const d = docSnap.data();
    return new HaritaEslesme({
      docId:     docSnap.id,
      svgId:     d.svgId ?? d.shapeId,   // her iki alan adını destekle
      ilceId:    d.ilceId    || null,
      ulke:      d.ulke      || varsayilanUlke,
      topoAd:    d.topoAd    || '',
      topoIl:    d.topoIl    || '',
      topoOkrug: d.topoOkrug || '',
      puan:      d.puan      ?? 0,
    });
  }

  toFirestore() {
    const data = {
      svgId:  this.svgId,
      ulke:   this.ulke,
      puan:   this.puan,
    };
    if (this.ilceId)    data.ilceId    = this.ilceId;
    if (this.topoAd)    data.topoAd    = this.topoAd;
    if (this.topoIl)    data.topoIl    = this.topoIl;
    if (this.topoOkrug) data.topoOkrug = this.topoOkrug;
    return data;
  }
}
