"use client";

import { TEST_USER_COPY } from "@/components/test-user/copy";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { TestUserStart } from "@/lib/test-user/test-user-start";

export interface TestUserSignInViewProps {
  hasError?: boolean;
  isPending?: boolean;
  name: string;
  onStart: (start: TestUserStart) => void | Promise<void>;
}

export function TestUserSignInView({
  hasError = false,
  isPending = false,
  name,
  onStart,
}: TestUserSignInViewProps) {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{TEST_USER_COPY.title}</CardTitle>
        <CardDescription>{TEST_USER_COPY.description(name)}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Button disabled={isPending} onClick={() => void onStart("sample")}>
          {TEST_USER_COPY.startSample}
        </Button>
        <Button
          variant="outline"
          disabled={isPending}
          onClick={() => void onStart("empty")}
        >
          {TEST_USER_COPY.startEmpty}
        </Button>
        <Button
          variant="outline"
          disabled={isPending}
          onClick={() => void onStart("keep")}
        >
          {TEST_USER_COPY.startKeep}
        </Button>
        <p role="status" className="text-xs text-muted-foreground">
          {isPending ? TEST_USER_COPY.pending : TEST_USER_COPY.replaceWarning}
        </p>
        {hasError && (
          <p role="alert" className="text-sm text-destructive">
            {TEST_USER_COPY.error}
          </p>
        )}
      </CardContent>
      <CardFooter className="justify-center text-sm">
        <a href="/sign-in" className="underline-offset-4 hover:underline">
          {TEST_USER_COPY.signInLink}
        </a>
      </CardFooter>
    </Card>
  );
}
