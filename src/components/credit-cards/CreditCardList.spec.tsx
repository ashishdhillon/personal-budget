import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CreditCardList,
  type CreditCardListProps,
} from "@/components/credit-cards/CreditCardList";
import { CREDIT_CARD_LIST_COPY as COPY } from "@/components/credit-cards/CreditCardList.copy";

afterEach(cleanup);

const rewards = { id: "rewards", name: "Rewards Card" };

function renderList(props: Partial<CreditCardListProps> = {}) {
  render(
    <CreditCardList
      cards={[rewards]}
      onAddCard={vi.fn()}
      onDeleteCard={vi.fn()}
      onEditCard={vi.fn()}
      {...props}
    />,
  );
}

describe("CreditCardList", () => {
  it("lists the cards", () => {
    renderList();
    expect(screen.getByRole("listitem").textContent).toContain("Rewards Card");
  });

  it("shows the empty state when there are no cards", () => {
    renderList({ cards: [] });
    expect(screen.getByText(COPY.emptyState)).toBeDefined();
  });

  it("does not show the empty state while loading", () => {
    renderList({ cards: [], isLoading: true });
    expect(screen.queryByText(COPY.emptyState)).toBeNull();
  });

  it("shows an error when the cards failed to load", () => {
    renderList({ cards: [], hasError: true });
    expect(screen.getByRole("alert").textContent).toBe(COPY.loadError);
  });

  it("calls onAddCard from the add button", () => {
    const onAddCard = vi.fn();
    renderList({ onAddCard });
    fireEvent.click(screen.getByRole("button", { name: COPY.addButton }));
    expect(onAddCard).toHaveBeenCalledOnce();
  });

  it("calls onEditCard with the row's card", () => {
    const onEditCard = vi.fn();
    renderList({ onEditCard });
    fireEvent.click(
      screen.getByRole("button", { name: COPY.editAriaLabel("Rewards Card") }),
    );
    expect(onEditCard).toHaveBeenCalledExactlyOnceWith(rewards);
  });

  it("calls onDeleteCard with the row's card", () => {
    const onDeleteCard = vi.fn();
    renderList({ onDeleteCard });
    fireEvent.click(
      screen.getByRole("button", {
        name: COPY.deleteAriaLabel("Rewards Card"),
      }),
    );
    expect(onDeleteCard).toHaveBeenCalledExactlyOnceWith(rewards);
  });

  it.each([
    ["shows", true, 1],
    ["hides", false, 0],
  ])("%s the stand-in expense hint", (_name, showReplaceHint, count) => {
    renderList({ showReplaceHint });
    expect(screen.queryAllByText(COPY.replaceHint)).toHaveLength(count);
  });
});
