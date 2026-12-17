import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CurrencyInput } from "@/components/currency-input/CurrencyInput";
import { CURRENCY_INPUT_COPY } from "@/components/currency-input/CurrencyInput.copy";

afterEach(cleanup);

describe("CurrencyInput", () => {
  it("shows a $ at the input's left edge", () => {
    render(<CurrencyInput aria-label="Amount" />);
    expect(
      screen.getByLabelText("Amount").parentElement?.textContent,
    ).toContain(CURRENCY_INPUT_COPY.prefix);
  });

  it("hides the $ from assistive technology", () => {
    render(<CurrencyInput aria-label="Amount" />);
    expect(
      screen.getByText(CURRENCY_INPUT_COPY.prefix).getAttribute("aria-hidden"),
    ).toBe("true");
  });

  it("is a numeric input", () => {
    render(<CurrencyInput aria-label="Amount" />);
    expect(screen.getByLabelText<HTMLInputElement>("Amount").type).toBe(
      "number",
    );
  });

  it("shows a placeholder amount without its own $", () => {
    render(<CurrencyInput aria-label="Amount" placeholderAmount={1200.5} />);
    expect(screen.getByLabelText<HTMLInputElement>("Amount").placeholder).toBe(
      "1,200.50",
    );
  });

  it("describes the amount as dollars to assistive technology", () => {
    render(<CurrencyInput aria-label="Amount" />);
    expect(
      screen.getByLabelText("Amount").getAttribute("aria-describedby"),
    ).toBe(screen.getByText(CURRENCY_INPUT_COPY.currencyDescription).id);
  });

  it("keeps the caller's description after the currency one", () => {
    render(
      <>
        <CurrencyInput aria-label="Amount" aria-describedby="save-mark" />
        <span id="save-mark">Saved</span>
      </>,
    );
    expect(
      screen.getByLabelText("Amount").getAttribute("aria-describedby"),
    ).toBe(
      `${screen.getByText(CURRENCY_INPUT_COPY.currencyDescription).id} save-mark`,
    );
  });

  it("keeps room for the $ when the caller sets padding", () => {
    render(<CurrencyInput aria-label="Amount" className="px-4" />);
    expect(screen.getByLabelText("Amount").className).toContain("pl-6");
  });
});
