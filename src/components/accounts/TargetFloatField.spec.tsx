import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TargetFloatField } from "@/components/accounts/TargetFloatField";
import { TARGET_FLOAT_FIELD_COPY } from "@/components/accounts/TargetFloatField.copy";

afterEach(cleanup);

describe("TargetFloatField", () => {
  it("passes on what is typed", () => {
    const onChange = vi.fn();
    render(
      <TargetFloatField
        error={undefined}
        id="float"
        onChange={onChange}
        value=""
      />,
    );
    fireEvent.change(screen.getByLabelText(TARGET_FLOAT_FIELD_COPY.label), {
      target: { value: "12x" },
    });
    expect(onChange).toHaveBeenCalledExactlyOnceWith("12x");
  });

  it("describes the input with its hint and error", () => {
    render(
      <TargetFloatField
        error={TARGET_FLOAT_FIELD_COPY.invalidError}
        hint={TARGET_FLOAT_FIELD_COPY.advancedHint}
        id="float"
        onChange={() => undefined}
        value="-5"
      />,
    );
    expect(
      screen
        .getByLabelText(TARGET_FLOAT_FIELD_COPY.label)
        .getAttribute("aria-describedby"),
    ).toBe("float-hint float-error");
  });
});
