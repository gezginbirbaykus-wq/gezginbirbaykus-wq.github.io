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
    // Koleksiyondan okundu; ulke alanı eksikse koleksiyona göre tamamla
    return snapshot.docs.map(d => HaritaEslesme.fromFirestore(d, ulke));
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
}
