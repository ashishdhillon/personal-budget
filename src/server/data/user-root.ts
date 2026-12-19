import { isStorableKey } from "@/lib/firebase/keys";

/**
 * Whole-account data access goes over the Admin SDK, which bypasses the
 * security rules, so the uid is the only thing standing between a caller and
 * another user's data. It always comes from a verified identity, and is
 * checked here too: an empty uid would address `users/` itself, every user at
 * once.
 */

/** The path of the user's whole data tree, `users/${uid}`. */
export function userRootPath(uid: string): string {
  if (!isStorableKey(uid)) {
    throw new Error("Refusing a uid that is not a single database key");
  }
  return `users/${uid}`;
}
