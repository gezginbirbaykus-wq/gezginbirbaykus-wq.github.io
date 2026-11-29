/**
 * Firebase Implementation: IlRepository
 * Clean Architecture - Data Layer
 */

import { IIlRepository } from '../../domain/repositories/IIlRepository.js';
import { Il } from '../../domain/entities/Il.js';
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

export class FirebaseIlRepository extends IIlRepository {
  constructor(db) {
    super();
    this.db = db;
    this.collectionName = 'iller';
  }

  async getAll() {
    const snapshot = await getDocs(collection(this.db, this.collectionName));
    return snapshot.docs.map(d => Il.fromFirestore(d));
  }

  async getById(id) {
    const docSnap = await getDoc(doc(this.db, this.collectionName, id));
    if (!docSnap.exists()) return null;
    return Il.fromFirestore(docSnap);
  }

  async getByUlkeId(ulkeId) {
    const q = query(
      collection(this.db, this.collectionName),
      where('ulkeId', '==', ulkeId),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => Il.fromFirestore(d));
  }

  async create(il) {
    const data = {
      ...il.toFirestore(),
      olusturuldu: serverTimestamp()
    };
    const docRef = await addDoc(collection(this.db, this.collectionName), data);
    return docRef.id;
  }

  async update(id, il) {
    const data = il.toFirestore();
    await updateDoc(doc(this.db, this.collectionName, id), data);
  }

  async delete(id) {
    await deleteDoc(doc(this.db, this.collectionName, id));
  }
}
