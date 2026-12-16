import { TEST_USER_COPY } from "@/components/test-user/copy";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export interface TestUserUnavailableProps {
  reason: keyof typeof TEST_USER_COPY.unavailable;
}

export function TestUserUnavailable({ reason }: TestUserUnavailableProps) {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{TEST_USER_COPY.unavailableTitle}</CardTitle>
        <CardDescription>{TEST_USER_COPY.unavailable[reason]}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm">
        <a href="/sign-in" className="underline-offset-4 hover:underline">
          {TEST_USER_COPY.signInLink}
        </a>
      </CardContent>
    </Card>
  );
}
