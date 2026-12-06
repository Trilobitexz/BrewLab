export function createAuthController(onUserChange, authService) {
  if (!authService?.configured) return { configured: false };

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
