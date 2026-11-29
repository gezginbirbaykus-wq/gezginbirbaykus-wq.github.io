/**
 * Firebase Implementation: IlceRepository
 * Clean Architecture - Data Layer
 */

import { IIlceRepository } from '../../domain/repositories/IIlceRepository.js';
import { Ilce } from '../../domain/entities/Ilce.js';
import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

export class FirebaseIlceRepository extends IIlceRepository {
  constructor(db) {
    super();
    this.db = db;
    this.collectionName = 'ilceler';
  }

  async getAll() {
    const snapshot = await getDocs(collection(this.db, this.collectionName));
    return snapshot.docs.map(d => Ilce.fromFirestore(d));
  }

  async getById(id) {
    const docSnap = await getDoc(doc(this.db, this.collectionName, id));
    if (!docSnap.exists()) return null;
    return Ilce.fromFirestore(docSnap);
  }

  async getByIlId(ilId) {
    const q = query(
      collection(this.db, this.collectionName),
      where('ilId', '==', ilId),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => Ilce.fromFirestore(d));
  }

  async create(ilce) {
    const data = {
      ...ilce.toFirestore(),
      olusturuldu: serverTimestamp(),
    };
    const docRef = await addDoc(collection(this.db, this.collectionName), data);
    return docRef.id;
  }

  async update(id, ilce) {
    await updateDoc(doc(this.db, this.collectionName, id), ilce.toFirestore());
  }

  async delete(id) {
    await deleteDoc(doc(this.db, this.collectionName, id));
  }
}
