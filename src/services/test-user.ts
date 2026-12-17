import { signInWithCustomToken } from "firebase/auth";

import { getClientAuth } from "@/lib/firebase/client";
import type { TestUserStart } from "@/lib/test-user/test-user-start";
import { fetchApi } from "@/services/api-fetch";
import { establishServerSession } from "@/services/auth";

interface TestUserResponseBody {
  token: string;
}

/** Signs in as this host's test user. Works only under `next dev`. */
export async function signInAsTestUser(start: TestUserStart): Promise<void> {
  const response = await fetchApi("/api/test-user", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ start }),
  });
  if (!response.ok) {
    throw new Error(
      `Test user request failed with status ${String(response.status)}`,
    );
  }
  const { token } = (await response.json()) as TestUserResponseBody;
  const credential = await signInWithCustomToken(getClientAuth(), token);
  await establishServerSession(credential.user);
}
