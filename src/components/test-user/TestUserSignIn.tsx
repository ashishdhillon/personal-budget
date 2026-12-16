"use client";

import { useState } from "react";

import { TestUserSignInView } from "@/components/test-user/TestUserSignInView";
import type { TestUserStart } from "@/lib/test-user/test-user-start";
import { signInAsTestUser } from "@/services/test-user";

export interface TestUserSignInProps {
  name: string;
  nextPath: string;
}

export function TestUserSignIn({ name, nextPath }: TestUserSignInProps) {
  const [isPending, setIsPending] = useState(false);
  const [hasError, setHasError] = useState(false);

  async function handleStart(start: TestUserStart) {
    setIsPending(true);
    setHasError(false);
    try {
      await signInAsTestUser(start);
      // A full load, so nothing cached for a previous user or data set survives.
      window.location.assign(nextPath);
    } catch (error) {
      console.error(error);
      setHasError(true);
      setIsPending(false);
    }
  }

  return (
    <TestUserSignInView
      hasError={hasError}
      isPending={isPending}
      name={name}
      onStart={handleStart}
    />
  );
}
