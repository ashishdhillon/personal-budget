import { headers } from "next/headers";

import { TestUserSignIn } from "@/components/test-user/TestUserSignIn";
import { TestUserUnavailable } from "@/components/test-user/TestUserUnavailable";
import { postAuthPath } from "@/lib/auth/post-auth-path";
import { checkTestUserHost } from "@/server/test-user/gate";

interface TestUserPageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}

export default async function TestUserPage({
  searchParams,
}: TestUserPageProps) {
  const { next } = await searchParams;
  const gate = checkTestUserHost(await headers());

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      {gate.name === undefined ? (
        <TestUserUnavailable reason={gate.refusal} />
      ) : (
        <TestUserSignIn
          name={gate.name}
          nextPath={postAuthPath(typeof next === "string" ? next : null)}
        />
      )}
    </div>
  );
}
