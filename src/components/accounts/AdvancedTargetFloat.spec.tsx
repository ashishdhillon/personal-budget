import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AdvancedTargetFloat } from "@/components/accounts/AdvancedTargetFloat";
import { TARGET_FLOAT_FIELD_COPY } from "@/components/accounts/TargetFloatField.copy";

afterEach(cleanup);

function field(value: string, error?: string) {
  return (
    <AdvancedTargetFloat
      error={error}
      id="float"
      onChange={() => undefined}
      value={value}
    />
  );
}

function toggle() {
  return screen.getByRole("button", {
    name: TARGET_FLOAT_FIELD_COPY.advancedToggle,
  });
}

describe("AdvancedTargetFloat", () => {
  it("starts collapsed without a value", () => {
    render(field(""));
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByLabelText(TARGET_FLOAT_FIELD_COPY.label)).toBeNull();
  });

  it("shows the field when expanded", () => {
    render(field(""));
    fireEvent.click(toggle());
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByLabelText(TARGET_FLOAT_FIELD_COPY.label)).toBeDefined();
  });

  it.each(["750", "0"])("starts expanded with a value of %s", (value) => {
    render(field(value));
    expect(
      screen.getByLabelText<HTMLInputElement>(TARGET_FLOAT_FIELD_COPY.label)
        .value,
    ).toBe(value);
  });

  it("expands to show an error on a collapsed value", () => {
    const { rerender } = render(field("-5"));
    fireEvent.click(toggle());
    rerender(field("-5", TARGET_FLOAT_FIELD_COPY.invalidError));
    expect(screen.getByRole("alert").textContent).toBe(
      TARGET_FLOAT_FIELD_COPY.invalidError,
    );
  });
});
