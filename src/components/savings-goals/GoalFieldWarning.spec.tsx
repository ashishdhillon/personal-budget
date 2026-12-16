import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { GOAL_LEDGER_FIELD_COPY } from "@/components/savings-goals/copy";
import { GoalFieldWarning } from "@/components/savings-goals/GoalFieldWarning";

afterEach(cleanup);

describe("GoalFieldWarning", () => {
  it("announces its message as a status", () => {
    render(
      <GoalFieldWarning>{GOAL_LEDGER_FIELD_COPY.moveWarning}</GoalFieldWarning>,
    );
    expect(screen.getByRole("status").textContent).toBe(
      GOAL_LEDGER_FIELD_COPY.moveWarning,
    );
  });
});
