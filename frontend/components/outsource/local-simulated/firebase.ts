import { initializeApp, getApps } from 'firebase/app';
import { getAnalytics } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider, RecaptchaVerifier, signInWithPopup, signInWithPhoneNumber, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, onSnapshot, query, where, orderBy, limit, connectFirestoreEmulator, Timestamp } from 'firebase/firestore';
import type { Firestore } from 'firebase/firestore';
import firebaseConfig from './firebase-applet-config.json';

// Prevent duplicate initialization in hot-reload
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Analytics: only init in browser, fail gracefully if unsupported
export const analytics: ReturnType<typeof getAnalytics> | null = null;

// Lazy-init Firestore with graceful fallback — the default database may not exist yet
// The 'Database not found' warning from Firebase is expected when the Firestore
// database hasn't been created in the Firebase Console yet. This is non-blocking
// for auth and other Firebase features.
const FIRESTORE_ENABLED = typeof process !== 'undefined'
  ? (process.env.NEXT_PUBLIC_FIRESTORE_ENABLED !== 'false')
  : true;

let _db: Firestore | null = null;
try {
  if (FIRESTORE_ENABLED) {
    _db = getFirestore(app);
  }
} catch (e) {
  // Expected when Firestore database hasn't been created in Firebase Console
}
export const db: Firestore | null = _db;


export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Optional: connect to Firestore emulator in development
if (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST) {
  try {
    if (_db) {
      connectFirestoreEmulator(_db, 'localhost', 8080);
    }
  } catch {}
}

// Error Handling Spec for Firestore Operations
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  if (process.env.NODE_ENV === "development") console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export type { User };
export {
  RecaptchaVerifier,
  signInWithPopup,
  signInWithPhoneNumber,
  signOut,
  onAuthStateChanged,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
};
