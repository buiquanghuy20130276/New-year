import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

// Firebase configuration
// You need to replace these with your actual Firebase config
const firebaseConfig = {
    apiKey: "AIzaSyCddxPxmQfPFE7bWRJN4MLtSQKy5Wv72w8",
    authDomain: "newyear-5b146.firebaseapp.com",
    projectId: "newyear-5b146",
    storageBucket: "newyear-5b146.firebasestorage.app",
    messagingSenderId: "437394844206",
    appId: "1:437394844206:web:8fcb9709344130cc524dbf",
    measurementId: "G-E142YS7DXR"
  };

// Initialize Firebase
const app = initializeApp(firebaseConfig)

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app)

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app)

// Initialize Firebase Storage and get a reference to the service
export const storage = getStorage(app)
