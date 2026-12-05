import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { connectFirestoreEmulator, getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { firebaseConfig, isFirebaseConfigured } from "../../core/firebase-config.js";
import { FIREBASE_EMULATOR_ENDPOINTS, getFirebaseRuntimeConfig } from "../../core/firebase-emulator-mode.mjs";

let services;

export function getFirebaseServices() {
  if (!isFirebaseConfigured()) {
    throw new Error("請先設定 src/core/firebase-config.js，再啟用 Firebase 服務。");
  }

  if (!services) {
    const runtime = getFirebaseRuntimeConfig(firebaseConfig, window.location);
    const existingApp = getApps().find((candidate) => candidate.name === '[DEFAULT]');
    if (runtime.emulator && existingApp && existingApp.options.projectId !== runtime.config.projectId) {
      throw new Error('Firebase 已以其他專案初始化；為避免 Emulator 連到錯誤專案，請重新載入本機頁面。');
    }
    const app = existingApp || initializeApp(runtime.config);
    const auth = getAuth(app);
    const db = getFirestore(app);
    if (runtime.emulator) {
      connectAuthEmulator(auth, `http://${FIREBASE_EMULATOR_ENDPOINTS.auth.host}:${FIREBASE_EMULATOR_ENDPOINTS.auth.port}`, { disableWarnings: true });
      connectFirestoreEmulator(db, FIREBASE_EMULATOR_ENDPOINTS.firestore.host, FIREBASE_EMULATOR_ENDPOINTS.firestore.port);
    }
    services = {
      app,
      auth,
      googleProvider: new GoogleAuthProvider(),
      db
    };
  }

  return services;
}
