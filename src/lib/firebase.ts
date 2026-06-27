// Firebase web SDK (publishable config — safe to commit)
import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";

export const firebaseConfig = {
  apiKey: "AIzaSyDGOkOBKcIT45Qys9X4YNm7-skEnEpl5uY",
  authDomain: "zoodidata.firebaseapp.com",
  projectId: "zoodidata",
  storageBucket: "zoodidata.firebasestorage.app",
  messagingSenderId: "641832122600",
  appId: "1:641832122600:web:18536992e470a7d820f15d",
  measurementId: "G-CG5Q4TWSXW",
};

let _app: FirebaseApp | null = null;
let _db: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (_app) return _app;
  _app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return _app;
}

export function db(): Firestore {
  if (_db) return _db;
  _db = getFirestore(getFirebaseApp());
  return _db;
}

export const ADMIN_TELEGRAM_ID = 7794276843;
