import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { firebaseConfig, isFirebaseConfigured } from "../../core/firebase-config.js";

let services;

export function getFirebaseServices() {
  if (!isFirebaseConfigured()) {
    throw new Error("請先設定 src/core/firebase-config.js，再啟用 Firebase 服務。");
  }

  if (!services) {
    const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    services = {
      app,
      auth: getAuth(app),
      googleProvider: new GoogleAuthProvider(),
      db: getFirestore(app)
    };
  }

  return services;
}
