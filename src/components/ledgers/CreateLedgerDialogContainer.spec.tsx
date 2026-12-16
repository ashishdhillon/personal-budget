import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CREATE_LEDGER_DIALOG_COPY } from "@/components/ledgers/copy";
import { CreateLedgerDialogContainer } from "@/components/ledgers/CreateLedgerDialogContainer";

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: { uid: "test-uid" }, loading: false }),
}));

const mockMutateAsync = vi.fn();

vi.mock("@/hooks/use-create-ledger", () => ({
  useCreateLedger: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("CreateLedgerDialogContainer", () => {
  it("renders CreateLedgerDialog when open", () => {
    render(
      <CreateLedgerDialogContainer
        open={true}
        onClose={vi.fn()}
        onCreated={vi.fn()}
      />,
    );
    expect(screen.getByText(CREATE_LEDGER_DIALOG_COPY.title)).toBeDefined();
  });

  it("does not render CreateLedgerDialog content when closed", () => {
    render(
      <CreateLedgerDialogContainer
        open={false}
        onClose={vi.fn()}
        onCreated={vi.fn()}
      />,
    );
    expect(screen.queryByText(CREATE_LEDGER_DIALOG_COPY.title)).toBeNull();
  });

  it("calls mutateAsync with CreateLedgerInput on valid submission", async () => {
    mockMutateAsync.mockResolvedValue({ id: "ledger-9" });
    render(
      <CreateLedgerDialogContainer
        open={true}
        onClose={vi.fn()}
        onCreated={vi.fn()}
      />,
    );

    fireEvent.change(
      screen.getByLabelText(CREATE_LEDGER_DIALOG_COPY.nameLabel),
      { target: { value: "My New Ledger" } },
    );
    fireEvent.click(screen.getByText(CREATE_LEDGER_DIALOG_COPY.submitButton));

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        name: "My New Ledger",
      });
    });
  });

  it("calls onClose after a successful submission", async () => {
    mockMutateAsync.mockResolvedValue({ id: "ledger-9" });
    const onClose = vi.fn();
    render(
      <CreateLedgerDialogContainer
        open={true}
        onClose={onClose}
        onCreated={vi.fn()}
      />,
    );

    fireEvent.change(
      screen.getByLabelText(CREATE_LEDGER_DIALOG_COPY.nameLabel),
      { target: { value: "Budget" } },
    );
    fireEvent.click(screen.getByText(CREATE_LEDGER_DIALOG_COPY.submitButton));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
  });

  it("calls onCreated with the new ledger's id after a successful submission", async () => {
    mockMutateAsync.mockResolvedValue({ id: "ledger-9" });
    const onCreated = vi.fn();
    render(
      <CreateLedgerDialogContainer
        open={true}
        onClose={vi.fn()}
        onCreated={onCreated}
      />,
    );

    fireEvent.change(
      screen.getByLabelText(CREATE_LEDGER_DIALOG_COPY.nameLabel),
      { target: { value: "Budget" } },
    );
    fireEvent.click(screen.getByText(CREATE_LEDGER_DIALOG_COPY.submitButton));

    await waitFor(() => {
      expect(onCreated).toHaveBeenCalledWith("ledger-9");
    });
  });

  it("does not call onCreated when creating fails", async () => {
    mockMutateAsync.mockRejectedValue(new Error("Network error"));
    const onCreated = vi.fn();
    render(
      <CreateLedgerDialogContainer
        open={true}
        onClose={vi.fn()}
        onCreated={onCreated}
      />,
    );

    fireEvent.change(
      screen.getByLabelText(CREATE_LEDGER_DIALOG_COPY.nameLabel),
      { target: { value: "Budget" } },
    );
    fireEvent.click(screen.getByText(CREATE_LEDGER_DIALOG_COPY.submitButton));

    await screen.findByText(CREATE_LEDGER_DIALOG_COPY.submitError);
    expect(onCreated).not.toHaveBeenCalled();
  });
});
