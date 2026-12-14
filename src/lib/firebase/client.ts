import { type FirebaseApp, getApps, initializeApp } from "firebase/app";
import {
  type Auth,
  browserPopupRedirectResolver,
  getAuth,
  initializeAuth,
  inMemoryPersistence,
} from "firebase/auth";

import { sendPageUser } from "@/lib/auth/page-user-header";
import { sharedSignInScope } from "@/lib/auth/shared-sign-in-scope";

const firebaseConfig = {
  apiKey: process.env["NEXT_PUBLIC_FIREBASE_API_KEY"],
  authDomain: process.env["NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"],
  projectId: process.env["NEXT_PUBLIC_FIREBASE_PROJECT_ID"],
  // Only needed for Realtime Database — remove if using Firestore only
  databaseURL: process.env["NEXT_PUBLIC_FIREBASE_DATABASE_URL"],
};

export function getClientApp(): FirebaseApp {
  return (
    getApps().find((a) => a.name === "[DEFAULT]") ??
    initializeApp(firebaseConfig)
  );
}

let clientAuth: Auth | undefined;

function createClientAuth(): Auth {
  if (
    typeof window === "undefined" ||
    sharedSignInScope(window.location.host) === undefined
  ) {
    return getAuth(getClientApp());
  }
  // Where sign-in is shared, the session cookie is the only lasting record of
  // who is signed in. Keeping the Firebase user in memory means a page load can
  // never start from a user stored earlier on this host (docs/shared-sign-in.md).
  const auth = initializeAuth(getClientApp(), {
    persistence: inMemoryPersistence,
    popupRedirectResolver: browserPopupRedirectResolver,
  });
  sendPageUser(auth);
  return auth;
}

export function getClientAuth(): Auth {
  clientAuth ??= createClientAuth();
  return clientAuth;
}
