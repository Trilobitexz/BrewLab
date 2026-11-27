// Copy the Web app configuration from Firebase Console > Project settings > Your apps.
// This client config identifies a Firebase project. Never place Admin SDK credentials here.
export const firebaseConfig = {
  apiKey: "AIzaSyD_jsMJIE7xtkjjQYQPDdjj1Njm1N4QklI",
  authDomain: "brewlab-trilobitexz-2026.firebaseapp.com",
  projectId: "brewlab-trilobitexz-2026",
  storageBucket: "brewlab-trilobitexz-2026.firebasestorage.app",
  messagingSenderId: "709635750342",
  appId: "1:709635750342:web:9539bf96af2dff88d39ac7"
};

export function isFirebaseConfigured() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId);
}
