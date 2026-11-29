/**
 * In-Memory Repository Mock'ları
 * Test altyapısı — Firebase gerektirmez.
 *
 * Gerçek repo davranışını taklit eder: alan adları,
 * id üretimi ve sorgu filtreleri aynı şekilde çalışır.
 */

// ── Ulke ───────────────────────────────────────────────────────────────────

export class InMemoryUlkeRepository {
  constructor(baslangic = []) {
    this._store = new Map(baslangic.map(u => [u.id, { ...u }]));
    this._nextId = 1;
  }

  async getAll() {
    return [...this._store.values()].map(u => ({ ...u }));
  }

  async getById(id) {
    const u = this._store.get(id);
    return u ? { ...u } : null;
  }

  async getByAd(ad) {
    if (!ad) return null;
    const hedef = ad.toLocaleLowerCase('tr').trim();
    for (const u of this._store.values()) {
      if ((u.ad || '').toLocaleLowerCase('tr').trim() === hedef) {
        return { ...u };
      }
    }
    return null;
  }

  async create(ulke) {
    const id = `ulke-${this._nextId++}`;
    this._store.set(id, { ...ulke, id });
    return id;
  }

  async update(id, ulke) {
    if (!this._store.has(id)) throw new Error('not found');
    this._store.set(id, { ...ulke, id });
  }

  async delete(id) {
    this._store.delete(id);
  }
}

// ── Il ─────────────────────────────────────────────────────────────────────

export class InMemoryIlRepository {
  constructor(baslangic = []) {
    this._store = new Map(baslangic.map(i => [i.id, { ...i }]));
    this._nextId = 1;
  }

  async getAll() {
    return [...this._store.values()].map(i => ({ ...i }));
  }

  async getById(id) {
    const i = this._store.get(id);
    return i ? { ...i } : null;
  }

  async getByUlkeId(ulkeId) {
    return [...this._store.values()]
      .filter(i => i.ulkeId === ulkeId)
      .map(i => ({ ...i }));
  }

  async create(il) {
    const id = `il-${this._nextId++}`;
    this._store.set(id, { ...il, id });
    return id;
  }

  async update(id, il) {
    if (!this._store.has(id)) throw new Error('not found');
    this._store.set(id, { ...il, id });
  }

  async delete(id) {
    this._store.delete(id);
  }
}

// ── Ilce ────────────────────────────────────────────────────────────────────

export class InMemoryIlceRepository {
  constructor(baslangic = []) {
    this._store = new Map(baslangic.map(i => [i.id, { ...i }]));
    this._nextId = 1;
  }

  async getAll() {
    return [...this._store.values()].map(i => ({ ...i }));
  }

  async getById(id) {
    const i = this._store.get(id);
    return i ? { ...i } : null;
  }

  async getByIlId(ilId) {
    return [...this._store.values()]
      .filter(i => i.ilId === ilId)
      .map(i => ({ ...i }));
  }

  async create(ilce) {
    const id = `ilce-${this._nextId++}`;
    this._store.set(id, { ...ilce, id });
    return id;
  }

  async update(id, ilce) {
    if (!this._store.has(id)) throw new Error('not found');
    this._store.set(id, { ...ilce, id });
  }

  async delete(id) {
    this._store.delete(id);
  }
}

// ── Harita ─────────────────────────────────────────────────────────────────

export class InMemoryHaritaRepository {
  constructor(baslangic = []) {
    // [docId, data] çiftleri
    this._store = new Map(baslangic.map(e => [e.docId, { ...e }]));
    this._nextId = 1;
  }

  async getByUlke(ulke) {
    return [...this._store.values()]
      .filter(e => e.ulke === ulke)
      .map(e => ({ ...e }));
  }

  async save(docId, eslesme) {
    if (docId) {
      this._store.set(docId, { ...eslesme, docId });
      return docId;
    }
    const id = `harita-${this._nextId++}`;
    this._store.set(id, { ...eslesme, docId: id });
    return id;
  }

  async removeByIlceId(ilceId) {
    let silinen = 0;
    for (const [docId, e] of this._store) {
      if (e.ilceId === ilceId) {
        this._store.delete(docId);
        silinen++;
      }
    }
    return silinen;
  }
}
