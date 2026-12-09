import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-app.js';
import {
  connectAuthEmulator, getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut,
} from 'https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js';
import {
  addDoc, collection, connectFirestoreEmulator, deleteField, doc, getFirestore,
  onSnapshot, runTransaction, serverTimestamp, updateDoc,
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
    remove: (id) => runTransaction(db, async (transaction) => {
      const origin = await transaction.get(doc(entries, id));
      if (!origin.exists()) return;

      // An entry may have changed categories, so check both sets of linked records.
      const archiveKey = `contact_${id}`;
      const linked = await Promise.all([
        transaction.get(doc(db, 'scoreContactProgress', id)),
        transaction.get(doc(db, 'scoreArchives', archiveKey)),
        transaction.get(doc(db, 'homeworkContactProgress', id)),
        transaction.get(doc(db, 'homeworkArchives', archiveKey)),
      ]);
      for (const item of linked) {
        if (item.exists()) transaction.delete(item.ref);
      }
      transaction.delete(origin.ref);
    }),
  };
}
