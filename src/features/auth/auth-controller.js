export function createAuthController(onUserChange, authService) {
  if (!authService?.configured) return { configured: false };

  const controller = {
    configured: true,
    redirectError: null,
    signIn: authService.signInWithGoogle,
    signOut: authService.signOutUser,
    unsubscribe: null,
    ready: null
  };

  controller.unsubscribe = authService.observeAuthState((user) => {
    void onUserChange(user);
  });

  controller.ready = Promise.resolve()
    .then(() => authService.getGoogleRedirectResult?.())
    .catch((error) => { controller.redirectError = error; });

  return controller;
}
