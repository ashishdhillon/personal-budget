import { z } from "zod";

import { Posture } from "@/lib/firebase/schema/investments";
import { reportUnreadableRecord } from "@/lib/firebase/unreadable-records";

const StoredUserSettingsSchema = z.object({
  reconciliationPosture: z.unknown().optional(),
});

export interface FirebaseUserSettings {
  reconciliationPosture?: string;
}

export interface UserSettings {
  reconciliationPosture: Posture;
}

const PostureSchema = z.enum(Posture);

// User settings must never crash the app on a bad value: an unknown or absent
// posture falls back to Balanced rather than throwing. An unknown one is the
// user's choice being lost, so it is reported like any unreadable record.
function readPosture(stored: unknown): Posture {
  if (stored === undefined) return Posture.Balanced;
  const posture = PostureSchema.safeParse(stored);
  if (posture.success) return posture.data;
  reportUnreadableRecord("settings/reconciliationPosture", posture.error);
  return Posture.Balanced;
}

export function firebaseToUserSettings(data: unknown): UserSettings {
  const stored = StoredUserSettingsSchema.parse(data);
  return { reconciliationPosture: readPosture(stored.reconciliationPosture) };
}

export function userSettingsToFirebase(
  settings: Partial<UserSettings>,
): FirebaseUserSettings {
  return {
    ...(settings.reconciliationPosture !== undefined
      ? { reconciliationPosture: settings.reconciliationPosture }
      : {}),
  };
}
