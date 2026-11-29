/**
 * admin/auth.js — Firebase Auth giriş/çıkış yönetimi
 */
import { auth } from '../firebase-config.js';
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';

/**
 * @param {function} onGiris  - Kullanıcı giriş yaptığında çağrılır
 * @param {function} onCikis  - Kullanıcı çıkış yaptığında çağrılır
 */
export function authDinle(onGiris, onCikis) {
  onAuthStateChanged(auth, user => (user ? onGiris(user) : onCikis()));
}

export async function girisYap(email, sifre) {
  await signInWithEmailAndPassword(auth, email, sifre);
}

export async function cikisYap() {
  await signOut(auth);
}
