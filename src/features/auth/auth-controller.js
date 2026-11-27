import { isFirebaseConfigured } from '../../core/firebase-config.js';

export async function createAuthController(onUserChange) {
  if (!isFirebaseConfigured()) return { configured: false };

  const authService = await import('../../infrastructure/firebase/auth-service.js');
  const unsubscribe = authService.observeAuthState((user) => {
    void onUserChange(user);
  });

  return {
    configured: true,
    signIn: authService.signInWithGoogle,
    signOut: authService.signOutUser,
    unsubscribe
  };
}
