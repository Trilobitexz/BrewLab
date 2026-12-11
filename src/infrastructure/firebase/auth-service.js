import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirebaseServices } from "./client.js";

export function observeAuthState(callback) {
  const { auth } = getFirebaseServices();
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle() {
  const { auth, googleProvider } = getFirebaseServices();
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    if (!['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(error?.code)) throw error;
    await signInWithRedirect(auth, googleProvider);
    return null;
  }
}

export async function getGoogleRedirectResult() {
  const { auth } = getFirebaseServices();
  const result = await getRedirectResult(auth);
  return result?.user ?? null;
}

export async function signOutUser() {
  const { auth } = getFirebaseServices();
  await signOut(auth);
}
