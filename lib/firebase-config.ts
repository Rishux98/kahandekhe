/**
 * Firebase web config, with no Firebase code attached: cheap to import anywhere.
 * These values are public by design: Firebase protects data with Auth and
 * security rules, not by hiding this config.
 *
 * Next.js inlines NEXT_PUBLIC_ values at build time, and only when written out in
 * full like this — don't read them through a variable name.
 */
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId,
);
