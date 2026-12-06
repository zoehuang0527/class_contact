import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js';
import {
  connectAuthEmulator, getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut,
} from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js';
import {
  addDoc, collection, connectFirestoreEmulator, deleteDoc, deleteField, doc, getFirestore,
  onSnapshot, serverTimestamp, updateDoc,
} from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js';

export function connectClassroom(config, useEmulators) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (useEmulators) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9199', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8189);
  }

  const entries = collection(db, 'entries');

  return {
    onUser: (callback) => onAuthStateChanged(auth, callback),
    onRole: (uid, onRole, onError) => onSnapshot(doc(db, 'members', uid), (snapshot) => {
      const role = snapshot.data()?.role;
      onRole(role === 'teacher' || role === 'reader' ? role : null);
    }, onError),
    onEntries: (onEntries, onError) => onSnapshot(entries, (snapshot) => {
      onEntries(snapshot.docs.map((entry) => {
        const data = entry.data({ serverTimestamps: 'estimate' });
        return { ...data, id: entry.id, createdAt: data.createdAt?.toMillis() ?? 0 };
      }));
    }, onError),
    signIn: (email, password) => signInWithEmailAndPassword(auth, email, password),
    signOut: () => signOut(auth),
    save: (id, fields) => id
      ? updateDoc(doc(entries, id), fields.category === 'exam'
        ? fields : { ...fields, subject: deleteField(), examType: deleteField() })
      : addDoc(entries, { ...fields, createdAt: serverTimestamp() }),
    remove: (id) => deleteDoc(doc(entries, id)),
  };
}
