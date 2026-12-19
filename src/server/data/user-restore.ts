import { getAdminDatabase } from "@/lib/firebase/admin";
import type { StoredUserData } from "@/lib/user-data";
import { userRootPath } from "@/server/data/user-root";

/**
 * Replaces everything under `users/${uid}` with `data`, in one write: the
 * database applies a `set` atomically, so the tree is either wholly the old
 * data or wholly the restored data. The path is built only from the verified
 * uid, so nothing in `data` can reach another user's tree. An empty `data`
 * clears the user's tree.
 */
export async function restoreUserData(
  uid: string,
  data: StoredUserData,
): Promise<void> {
  await getAdminDatabase().ref(userRootPath(uid)).set(data);
}
