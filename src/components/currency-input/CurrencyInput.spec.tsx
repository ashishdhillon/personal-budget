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

  it("asks for a decimal keypad when the amount can't be negative", () => {
    expect(renderInput({ nonNegative: true }).inputMode).toBe("decimal");
  });

  it("asks for the full keyboard, which has a minus key, when the amount can be negative", () => {
    expect(renderInput().inputMode).toBe("text");
  });

  it("shows the amount with thousands separators when not focused", () => {
    expect(renderInput({ amount: 1250.75 }).value).toBe("1,250.75");
  });

  it("shows the plain amount while focused", () => {
    const input = renderInput({ amount: 1250.75 });
    fireEvent.focus(input);
    expect(input.value).toBe("1250.75");
  });

  it("keeps the amount selected when focus arrives with it selected", () => {
    const input = renderInput({ amount: 1250 });
    input.setSelectionRange(0, input.value.length);
    fireEvent.focus(input);
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 4]);
  });

  it("shows a stored amount with extra decimals in cents while focused", () => {
    const input = renderInput({ amount: 12.346 });
    fireEvent.focus(input);
    expect(input.value).toBe("12.35");
  });

  it("shows a tiny negative amount as 0.00, not -0.00", () => {
    expect(renderInput({ amount: -0.004 }).value).toBe("0.00");
  });

  it("keeps half-typed cents when the parent passes the amount back", () => {
    const props = { "aria-label": "Amount", onAmountChange: vi.fn() };
    const { rerender } = render(<CurrencyInput {...props} amount={12} />);
    const input = screen.getByLabelText<HTMLInputElement>("Amount");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "12.50" } });
    rerender(<CurrencyInput {...props} amount={12.5} />);
    expect(input.value).toBe("12.50");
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

  it("shows cents on a whole amount when not focused", () => {
    expect(renderInput({ amount: 1250 }).value).toBe("1,250.00");
  });

  it("refuses a third decimal digit", () => {
    const onAmountChange = vi.fn();
    const input = renderInput({ amount: 12.34, onAmountChange });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "12.345" } });
    expect(onAmountChange).not.toHaveBeenCalled();
  });

  it("rounds a pasted amount with more than two decimals to cents", () => {
    const onAmountChange = vi.fn();
    const input = renderInput({ onAmountChange });
    fireEvent.focus(input);
    fireEvent.paste(input, {
      clipboardData: { getData: () => "1,250.755" },
    });
    expect(onAmountChange).toHaveBeenCalledWith(1250.76);
  });

  it("shows the rounded amount after pasting extra decimals", () => {
    const input = renderInput();
    fireEvent.focus(input);
    fireEvent.paste(input, {
      clipboardData: { getData: () => "1,250.755" },
    });
    expect(input.value).toBe("1250.76");
  });

  it("shows an amount that changes elsewhere while focused", () => {
    const props = {
      "aria-label": "Amount",
      onAmountChange: vi.fn(),
    };
    const { rerender } = render(<CurrencyInput {...props} amount={50} />);
    const input = screen.getByLabelText<HTMLInputElement>("Amount");
    fireEvent.focus(input);
    rerender(<CurrencyInput {...props} amount={6200} />);
    expect(input.value).toBe("6200");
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
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key });
    expect(onAmountChange).toHaveBeenCalledWith(expected);
  });

  it("steps an empty input up from zero", () => {
    const onAmountChange = vi.fn();
    const input = renderInput({ onAmountChange });
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(onAmountChange).toHaveBeenCalledWith(0.01);
  });

  it("leaves a modified arrow key to text editing", () => {
    const onAmountChange = vi.fn();
    const input = renderInput({ amount: 100, onAmountChange });
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "ArrowUp", shiftKey: true });
    expect(onAmountChange).not.toHaveBeenCalled();
  });

  it("shows a half-typed decimal point with cents once focus leaves", () => {
    const input = renderInput({ amount: 12 });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "12." } });
    fireEvent.blur(input);
    expect(input.value).toBe("12.00");
  });

  it("keeps the caret where a refused keystroke was typed", async () => {
    const input = renderInput({ amount: 1234.51 });
    fireEvent.focus(input);
    // "x" typed after "1234": the browser's caret is then just past it.
    fireEvent.change(input, {
      target: { selectionStart: 5, value: "1234x.51" },
    });
    await Promise.resolve();
    expect([input.value, input.selectionStart]).toEqual(["1234.51", 4]);
  });

  it("keeps the amount selected when the key typed over it is refused", async () => {
    const input = renderInput({ amount: 115, nonNegative: true });
    fireEvent.focus(input);
    // "-" typed over the selected "115".
    fireEvent.change(input, { target: { selectionStart: 1, value: "-" } });
    await Promise.resolve();
    expect([input.value, input.selectionStart, input.selectionEnd]).toEqual([
      "115",
      0,
      3,
    ]);
  });

  it.each([
    ["after a whole amount", 12, ".345"],
    ["that makes a third decimal digit", 12.3, "45"],
  ])("rounds a paste %s to cents", (_name, amount, pasted) => {
    const onAmountChange = vi.fn();
    const input = renderInput({ amount, onAmountChange });
    fireEvent.focus(input);
    input.setSelectionRange(input.value.length, input.value.length);
    fireEvent.paste(input, { clipboardData: { getData: () => pasted } });
    expect(onAmountChange).toHaveBeenCalledWith(12.35);
  });

  it("cancels a paste that isn't an amount, so the selection stays", () => {
    const input = renderInput({ amount: 115 });
    fireEvent.focus(input);
    const allowed = fireEvent.paste(input, {
      clipboardData: { getData: () => "115 USD" },
    });
    expect(allowed).toBe(false);
  });

  it("leaves an empty amount that can't be negative empty on the down arrow", () => {
    const onAmountChange = vi.fn();
    const input = renderInput({ nonNegative: true, onAmountChange });
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(onAmountChange).not.toHaveBeenCalled();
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
    fireEvent.focus(input);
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
