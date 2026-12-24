export { initializeApp } from 'firebase/app';
export { getAuth, onAuthStateChanged, signInWithCredential, signInWithPopup, signOut, OAuthProvider, GoogleAuthProvider, connectAuthEmulator } from 'firebase/auth';
export { getFirestore, collection, doc, getDocs, setDoc, updateDoc, deleteDoc, query, where, serverTimestamp, connectFirestoreEmulator } from 'firebase/firestore/lite';
