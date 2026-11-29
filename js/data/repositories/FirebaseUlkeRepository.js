/**
 * Firebase Implementation: UlkeRepository
 * Clean Architecture - Data Layer
 * 
 * IUlkeRepository interface'ini Firebase ile implement eder.
 * Infrastructure detaylarını (Firebase) içerir.
 */

import { IUlkeRepository } from '../../domain/repositories/IUlkeRepository.js';
import { Ulke } from '../../domain/entities/Ulke.js';
import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

export class FirebaseUlkeRepository extends IUlkeRepository {
  constructor(db) {
    super();
    this.db = db;
    this.collectionName = 'ulkeler';
  }

  async getAll() {
    const snapshot = await getDocs(collection(this.db, this.collectionName));
    return snapshot.docs.map(d => Ulke.fromFirestore(d));
  }

  async getById(id) {
    const docSnap = await getDoc(doc(this.db, this.collectionName, id));
    if (!docSnap.exists()) return null;
    return Ulke.fromFirestore(docSnap);
  }

  async getByAd(ad) {
    if (!ad) return null;
    const snapshot = await getDocs(collection(this.db, this.collectionName));
    const hedef = ad.toLocaleLowerCase('tr').trim();
    const bulunan = snapshot.docs.find(d =>
      (d.data().ad || '').toLocaleLowerCase('tr').trim() === hedef
    );
    return bulunan ? Ulke.fromFirestore(bulunan) : null;
  }

  async create(ulke) {
    const data = {
      ...ulke.toFirestore(),
      olusturuldu: serverTimestamp()
    };
    const docRef = await addDoc(collection(this.db, this.collectionName), data);
    return docRef.id;
  }

  async update(id, ulke) {
    const data = ulke.toFirestore();
    await updateDoc(doc(this.db, this.collectionName, id), data);
  }

  async delete(id) {
    await deleteDoc(doc(this.db, this.collectionName, id));
  }
}
