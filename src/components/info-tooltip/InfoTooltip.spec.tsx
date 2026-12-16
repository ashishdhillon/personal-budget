import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { InfoTooltip } from "@/components/info-tooltip/InfoTooltip";

afterEach(cleanup);

const LABEL = "Change this month";

// Base UI gives the popup no tooltip role, so find it by its slot.
const popupText = () =>
  document.querySelector('[data-slot="tooltip-content"]')?.textContent;

// A tap: a touch pointerdown, then the click it produces, which may not say
// which pointer made it.
async function tap(element: HTMLElement) {
  await act(async () => {
    fireEvent.pointerDown(element, { pointerType: "touch" });
    fireEvent.click(element);
    await Promise.resolve();
  });
}

function renderTooltip() {
  render(<InfoTooltip label={LABEL}>(+$1,500.00)</InfoTooltip>);
  return screen.getByRole("button");
}

describe("InfoTooltip", () => {
  it("gives screen readers the label as part of the text", () => {
    expect(renderTooltip().textContent).toContain(LABEL);
  });

  it("shows an info icon as a cue that there is more information", () => {
    expect(renderTooltip().querySelector("svg")).not.toBeNull();
  });

  it("is closed until the text is used", () => {
    renderTooltip();
    expect(popupText()).toBeUndefined();
  });

  it("opens at once on hover", async () => {
    const trigger = renderTooltip();
    await act(async () => {
      fireEvent.pointerEnter(trigger, { pointerType: "mouse" });
      fireEvent.mouseEnter(trigger);
      fireEvent.mouseMove(trigger);
      // Far less than Base UI's 600ms default hover delay.
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(popupText()).toBe(LABEL);
  });

  it("opens on keyboard focus", async () => {
    const trigger = renderTooltip();
    await act(async () => {
      trigger.focus();
      await Promise.resolve();
    });
    expect(popupText()).toBe(LABEL);
  });

  it("opens on tap, where there is no hover", async () => {
    const trigger = renderTooltip();
    await tap(trigger);
    expect(popupText()).toBe(LABEL);
  });

  it("closes on a second tap", async () => {
    const trigger = renderTooltip();
    await tap(trigger);
    await tap(trigger);
    expect(popupText()).toBeUndefined();
  });

  it("shows the info icon by default", () => {
    expect(renderTooltip().querySelector('[data-icon="info"]')).not.toBeNull();
  });

  describe("warning form", () => {
    function renderWarning() {
      render(<InfoTooltip label={LABEL} variant="warning" />);
      return screen.getByRole("button");
    }

    it("shows the warning triangle as its only cue", () => {
      const icons = Array.from(renderWarning().querySelectorAll("svg"));
      expect(icons.map((icon) => icon.getAttribute("data-icon"))).toEqual([
        "warning",
      ]);
    });

    it("opens on keyboard focus", async () => {
      const trigger = renderWarning();
      await act(async () => {
        trigger.focus();
        await Promise.resolve();
      });
      expect(popupText()).toBe(LABEL);
    });

    it("opens on tap", async () => {
      const trigger = renderWarning();
      await tap(trigger);
      expect(popupText()).toBe(LABEL);
    });
  });

  it("stays open when clicked with a mouse", async () => {
    const trigger = renderTooltip();
    await act(async () => {
      fireEvent.pointerDown(trigger, { pointerType: "mouse" });
      fireEvent.click(trigger);
      fireEvent.pointerDown(trigger, { pointerType: "mouse" });
      fireEvent.click(trigger);
      await Promise.resolve();
    });
    expect(popupText()).toBe(LABEL);
  });
});
