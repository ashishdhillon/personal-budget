import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { isTestUserStart } from "@/lib/test-user/test-user-start";
import { checkTestUserRequest } from "@/server/test-user/gate";
import { provisionTestUser } from "@/server/test-user/provision";

interface TestUserRequestBody {
  start?: unknown;
}

// Returns a custom token for the test user that belongs to this request's host,
// after setting its starting data. The caller chooses only the starting data:
// the user always comes from the host.
export async function POST(request: NextRequest) {
  const gate = checkTestUserRequest(request.headers);
  if (gate.name === undefined) {
    return NextResponse.json({ error: gate.refusal }, { status: 403 });
  }

  const { start } = (await request.json()) as TestUserRequestBody;
  if (!isTestUserStart(start)) {
    return NextResponse.json({ error: "Invalid start" }, { status: 400 });
  }

  const token = await provisionTestUser(gate.name, start);
  return NextResponse.json({ token });
}
