import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CurrencyInput,
  type CurrencyInputProps,
} from "@/components/currency-input/CurrencyInput";
import { CURRENCY_INPUT_COPY } from "@/components/currency-input/CurrencyInput.copy";

afterEach(cleanup);

function renderInput(props: Partial<CurrencyInputProps> = {}) {
  render(
    <CurrencyInput
      aria-label="Amount"
      amount={undefined}
      onAmountChange={vi.fn()}
      {...props}
    />,
  );
  return screen.getByLabelText<HTMLInputElement>("Amount");
}

describe("CurrencyInput", () => {
  it("shows a $ at the input's left edge", () => {
    expect(renderInput().parentElement?.textContent).toContain(
      CURRENCY_INPUT_COPY.prefix,
    );
  });

  it("hides the $ from assistive technology", () => {
    renderInput();
    expect(
      screen.getByText(CURRENCY_INPUT_COPY.prefix).getAttribute("aria-hidden"),
    ).toBe("true");
  });

  it("asks for a decimal keypad", () => {
    expect(renderInput().inputMode).toBe("decimal");
  });

  it("shows the amount with thousands separators when not focused", () => {
    expect(renderInput({ amount: 1250.75 }).value).toBe("1,250.75");
  });

  it("shows the plain amount while focused", () => {
    const input = renderInput({ amount: 1250.75 });
    fireEvent.focus(input);
    expect(input.value).toBe("1250.75");
  });

  it("shows the separators again once focus leaves", () => {
    const input = renderInput({ amount: 1250.75 });
    fireEvent.focus(input);
    fireEvent.blur(input);
    expect(input.value).toBe("1,250.75");
  });

  it("is empty with no amount", () => {
    expect(renderInput().value).toBe("");
  });

  it("reports a typed amount", () => {
    const onAmountChange = vi.fn();
    const input = renderInput({ onAmountChange });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "8500.25" } });
    expect(onAmountChange).toHaveBeenCalledWith(8500.25);
  });

  it("reads an amount typed or pasted with commas", () => {
    const onAmountChange = vi.fn();
    const input = renderInput({ onAmountChange });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "1,250.75" } });
    expect(onAmountChange).toHaveBeenCalledWith(1250.75);
  });

  it("reports a cleared amount as undefined", () => {
    const onAmountChange = vi.fn();
    const input = renderInput({ amount: 40, onAmountChange });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "" } });
    expect(onAmountChange).toHaveBeenCalledWith(undefined);
  });

  it("ignores text that isn't an amount", () => {
    const onAmountChange = vi.fn();
    const input = renderInput({ amount: 40, onAmountChange });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "40x" } });
    expect(onAmountChange).not.toHaveBeenCalled();
  });

  it("keeps a half-typed decimal point while focused", () => {
    const input = renderInput({ amount: 12 });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "12." } });
    expect(input.value).toBe("12.");
  });

  it.each([
    ["ArrowUp", 100.01],
    ["ArrowDown", 99.99],
  ])("steps the amount by a cent with %s", (key, expected) => {
    const onAmountChange = vi.fn();
    const input = renderInput({ amount: 100, onAmountChange });
    fireEvent.keyDown(input, { key });
    expect(onAmountChange).toHaveBeenCalledWith(expected);
  });

  it("steps an empty input up from zero", () => {
    const onAmountChange = vi.fn();
    const input = renderInput({ onAmountChange });
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(onAmountChange).toHaveBeenCalledWith(0.01);
  });

  it("refuses a minus sign when the amount can't be negative", () => {
    const onAmountChange = vi.fn();
    const input = renderInput({ amount: 5, nonNegative: true, onAmountChange });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "-5" } });
    expect(onAmountChange).not.toHaveBeenCalled();
  });

  it("stops the down arrow at zero when the amount can't be negative", () => {
    const onAmountChange = vi.fn();
    const input = renderInput({ amount: 0, nonNegative: true, onAmountChange });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(onAmountChange).not.toHaveBeenCalled();
  });

  it("shows a placeholder amount with separators and without its own $", () => {
    expect(renderInput({ placeholderAmount: 1650 }).placeholder).toBe(
      "1,650.00",
    );
  });

  it("describes the amount as dollars to assistive technology", () => {
    expect(renderInput().getAttribute("aria-describedby")).toBe(
      screen.getByText(CURRENCY_INPUT_COPY.currencyDescription).id,
    );
  });

  it("keeps the caller's description after the currency one", () => {
    const input = renderInput({ "aria-describedby": "save-mark" });
    expect(input.getAttribute("aria-describedby")).toBe(
      `${screen.getByText(CURRENCY_INPUT_COPY.currencyDescription).id} save-mark`,
    );
  });

  it("keeps room for the $ when the caller sets padding", () => {
    expect(renderInput({ className: "px-4" }).className).toContain("pl-6");
  });
});
