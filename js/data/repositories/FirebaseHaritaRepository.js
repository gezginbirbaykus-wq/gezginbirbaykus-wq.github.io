/**
 * Firebase Implementation: HaritaRepository
 * Clean Architecture - Data Layer
 */

import { IHaritaRepository } from '../../domain/repositories/IHaritaRepository.js';
import { HaritaEslesme } from '../../domain/entities/HaritaEslesme.js';
import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  writeBatch,
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

export class FirebaseHaritaRepository extends IHaritaRepository {
  constructor(db) {
    super();
    this.db = db;
  }

  _getCollectionName(ulke) {
    return ulke === 'SRB' ? 'srbHaritaEslesme' : 'haritaEslesme';
  }

  async getByUlke(ulke) {
    const collectionName = this._getCollectionName(ulke);
    const snapshot = await getDocs(collection(this.db, collectionName));
    const sonuclar = [];
    snapshot.docs.forEach(d => {
      const data = d.data();
      // svgId veya shapeId olmayan bozuk kayıtları sessizce atla
      if (!data.svgId && !data.shapeId) return;
      try {
        sonuclar.push(HaritaEslesme.fromFirestore(d, ulke));
      } catch (e) {
        console.warn(`HaritaEslesme atlandı (${d.id}):`, e.message);
      }
    });
    return sonuclar;
  }

  async save(docId, eslesme) {
    const collectionName = this._getCollectionName(eslesme.ulke);
    const data = eslesme.toFirestore();

    if (docId) {
      await updateDoc(doc(this.db, collectionName, docId), data);
      return docId;
    } else {
      const docRef = await addDoc(collection(this.db, collectionName), data);
      return docRef.id;
    }
  }

  async removeByIlceId(ilceId) {
    const colNames = ['haritaEslesme', 'srbHaritaEslesme'];
    let toplam = 0;
    for (const col of colNames) {
      const q   = query(collection(this.db, col), where('ilceId', '==', ilceId));
      const snp = await getDocs(q);
      if (snp.empty) continue;
      const batch = writeBatch(this.db);
      snp.docs.forEach(d => batch.delete(doc(this.db, col, d.id)));
      await batch.commit();
      toplam += snp.size;
    }
    return toplam;
  }
}
