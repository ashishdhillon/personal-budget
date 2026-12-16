import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  AllocationRow,
  type AllocationRowProps,
} from "@/components/investments/AllocationRow";
import { TARGET_ALLOCATION_COPY } from "@/components/investments/copy";
import { makeInvestmentAccount } from "@/lib/reconciliation/fixtures";

afterEach(cleanup);

const bonds = makeInvestmentAccount({
  id: "bonds",
  name: "Bonds",
  targetPercent: 40,
});

function renderRow(overrides: Partial<AllocationRowProps> = {}) {
  render(
    <AllocationRow
      account={bonds}
      month={undefined}
      onDelete={vi.fn()}
      onEdit={vi.fn()}
      share={undefined}
      {...overrides}
    />,
  );
}

function bar(label: string) {
  return screen.getByRole("progressbar", { name: label });
}

describe("AllocationRow — targets only", () => {
  it("charts the target", () => {
    renderRow();
    expect(
      bar(TARGET_ALLOCATION_COPY.barLabel("Bonds")).getAttribute(
        "aria-valuenow",
      ),
    ).toBe("40");
  });

  it("has no current-share bar", () => {
    renderRow();
    expect(
      screen.queryByRole("progressbar", {
        name: TARGET_ALLOCATION_COPY.currentBarLabel("Bonds"),
      }),
    ).toBeNull();
  });
});

describe("AllocationRow — with a current share", () => {
  const share = { deviation: -7.5, percent: 32.5 };

  it("charts the current share", () => {
    renderRow({ month: "October 2026", share });
    expect(
      bar(TARGET_ALLOCATION_COPY.currentBarLabel("Bonds")).getAttribute(
        "aria-valuenow",
      ),
    ).toBe("32.5");
  });

  it("labels the target", () => {
    renderRow({ month: "October 2026", share });
    expect(
      screen.getByText(TARGET_ALLOCATION_COPY.targetLabel(40)),
    ).toBeDefined();
  });

  it("marks the target on the bar", () => {
    renderRow({ month: "October 2026", share });
    expect(screen.getByTestId("bar-marker").style.left).toBe("40%");
  });

  it("compares the share with the target", () => {
    renderRow({ compareWithTarget: true, month: "October 2026", share });
    expect(
      screen.getByText(TARGET_ALLOCATION_COPY.current(32.5, -7.5)),
    ).toBeDefined();
  });

  it("shows the share alone when it can't be compared", () => {
    renderRow({ month: "October 2026", share });
    expect(
      screen.getByText(TARGET_ALLOCATION_COPY.currentOnly(32.5)),
    ).toBeDefined();
  });
});

describe("AllocationRow — no balance that month", () => {
  it("says no balance was saved", () => {
    renderRow({ month: "October 2026" });
    expect(
      screen.getByText(TARGET_ALLOCATION_COPY.noBalance("October 2026")),
    ).toBeDefined();
  });

  it("draws an empty bar with the target marked", () => {
    renderRow({ month: "October 2026" });
    expect(
      bar(TARGET_ALLOCATION_COPY.currentBarLabel("Bonds")).getAttribute(
        "aria-valuenow",
      ),
    ).toBe("0");
  });
});

describe("AllocationRow — actions", () => {
  it("edits the holding", () => {
    const onEdit = vi.fn();
    renderRow({ onEdit });
    fireEvent.click(
      screen.getByLabelText(TARGET_ALLOCATION_COPY.editLabel("Bonds")),
    );
    expect(onEdit).toHaveBeenCalledWith(bonds);
  });
});
