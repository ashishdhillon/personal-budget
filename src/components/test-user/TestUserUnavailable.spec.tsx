import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { TEST_USER_COPY } from "@/components/test-user/copy";
import { TestUserUnavailable } from "@/components/test-user/TestUserUnavailable";

afterEach(cleanup);

describe("TestUserUnavailable", () => {
  it("explains why the test user is unavailable", () => {
    render(<TestUserUnavailable reason="not-staging" />);
    expect(
      screen.getByText(TEST_USER_COPY.unavailable["not-staging"]),
    ).toBeDefined();
  });
});
