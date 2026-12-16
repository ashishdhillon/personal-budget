import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { USER_PROFILE_COPY } from "@/components/profile/copy";
import { UserProfileView } from "@/components/profile/UserProfileView";

afterEach(cleanup);

function makeProps(
  overrides: Partial<Parameters<typeof UserProfileView>[0]> = {},
) {
  return {
    displayName: "Jane Smith",
    email: "jane@example.com",
    onUpdateDisplayName: vi.fn().mockResolvedValue(undefined),
    onUpdateEmail: vi.fn().mockResolvedValue(undefined),
    onUpdatePassword: vi.fn().mockResolvedValue(undefined),
    onSignOut: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe("UserProfileView", () => {
  it("renders the page title", () => {
    render(<UserProfileView {...makeProps()} />);
    expect(screen.getByText(USER_PROFILE_COPY.title)).toBeDefined();
  });

  it("pre-populates the display name field from props", () => {
    render(<UserProfileView {...makeProps({ displayName: "Jane Smith" })} />);
    const input = screen.getByLabelText(USER_PROFILE_COPY.displayNameLabel);
    expect((input as HTMLInputElement).value).toBe("Jane Smith");
  });

  it("pre-populates the email field from props", () => {
    render(<UserProfileView {...makeProps({ email: "jane@example.com" })} />);
    const input = screen.getByLabelText(USER_PROFILE_COPY.changeEmailLabel);
    expect((input as HTMLInputElement).value).toBe("jane@example.com");
  });

  it("calls onUpdateDisplayName with new value on submit", () => {
    const onUpdateDisplayName = vi.fn().mockResolvedValue(undefined);
    render(<UserProfileView {...makeProps({ onUpdateDisplayName })} />);
    const input = screen.getByLabelText(USER_PROFILE_COPY.displayNameLabel);
    fireEvent.change(input, { target: { value: "New Name" } });
    fireEvent.submit(input.closest("form")!);
    expect(onUpdateDisplayName).toHaveBeenCalledWith("New Name");
  });

  it("calls onUpdateEmail with new value on submit", () => {
    const onUpdateEmail = vi.fn().mockResolvedValue(undefined);
    render(<UserProfileView {...makeProps({ onUpdateEmail })} />);
    const input = screen.getByLabelText(USER_PROFILE_COPY.changeEmailLabel);
    fireEvent.change(input, { target: { value: "new@example.com" } });
    fireEvent.submit(input.closest("form")!);
    expect(onUpdateEmail).toHaveBeenCalledWith("new@example.com");
  });

  it("calls onUpdatePassword with current and new password on submit", () => {
    const onUpdatePassword = vi.fn().mockResolvedValue(undefined);
    render(<UserProfileView {...makeProps({ onUpdatePassword })} />);
    const currentInput = screen.getByLabelText(
      USER_PROFILE_COPY.changePasswordCurrentLabel,
    );
    const newInput = screen.getByLabelText(
      USER_PROFILE_COPY.changePasswordNewLabel,
    );
    fireEvent.change(currentInput, { target: { value: "oldPass" } });
    fireEvent.change(newInput, { target: { value: "newPass" } });
    fireEvent.submit(currentInput.closest("form")!);
    expect(onUpdatePassword).toHaveBeenCalledWith("oldPass", "newPass");
  });

  it("calls onSignOut when the sign out button is clicked", () => {
    const onSignOut = vi.fn().mockResolvedValue(undefined);
    render(<UserProfileView {...makeProps({ onSignOut })} />);
    fireEvent.click(screen.getByText(USER_PROFILE_COPY.signOutButton));
    expect(onSignOut).toHaveBeenCalled();
  });

  it("renders section headings", () => {
    render(<UserProfileView {...makeProps()} />);
    expect(
      screen.getByText(USER_PROFILE_COPY.profileSectionTitle),
    ).toBeDefined();
    expect(screen.getByText(USER_PROFILE_COPY.emailSectionTitle)).toBeDefined();
    expect(
      screen.getByText(USER_PROFILE_COPY.passwordSectionTitle),
    ).toBeDefined();
  });

  describe("passwordless account", () => {
    it("shows the passwordless note instead of the password form", () => {
      render(<UserProfileView {...makeProps({ isPasswordless: true })} />);
      expect(
        screen.getByText(USER_PROFILE_COPY.passwordlessNote),
      ).toBeDefined();
    });

    it("does not render the password inputs", () => {
      render(<UserProfileView {...makeProps({ isPasswordless: true })} />);
      expect(
        screen.queryByLabelText(USER_PROFILE_COPY.changePasswordCurrentLabel),
      ).toBeNull();
    });

    it("does not show the passwordless note for a password account", () => {
      render(<UserProfileView {...makeProps({ isPasswordless: false })} />);
      expect(screen.queryByText(USER_PROFILE_COPY.passwordlessNote)).toBeNull();
    });
  });

  describe("error handling", () => {
    it("shows display name error when onUpdateDisplayName rejects", async () => {
      const onUpdateDisplayName = vi
        .fn()
        .mockRejectedValue(new Error("Name update failed"));
      render(<UserProfileView {...makeProps({ onUpdateDisplayName })} />);
      const input = screen.getByLabelText(USER_PROFILE_COPY.displayNameLabel);
      fireEvent.submit(input.closest("form")!);
      await waitFor(() => {
        expect(screen.getByText("Name update failed")).toBeDefined();
      });
    });

    it("shows email error when onUpdateEmail rejects", async () => {
      const onUpdateEmail = vi
        .fn()
        .mockRejectedValue(new Error("Email update failed"));
      render(<UserProfileView {...makeProps({ onUpdateEmail })} />);
      const input = screen.getByLabelText(USER_PROFILE_COPY.changeEmailLabel);
      fireEvent.submit(input.closest("form")!);
      await waitFor(() => {
        expect(screen.getByText("Email update failed")).toBeDefined();
      });
    });

    it("shows password error when onUpdatePassword rejects", async () => {
      const onUpdatePassword = vi
        .fn()
        .mockRejectedValue(new Error("Wrong password"));
      render(<UserProfileView {...makeProps({ onUpdatePassword })} />);
      const currentInput = screen.getByLabelText(
        USER_PROFILE_COPY.changePasswordCurrentLabel,
      );
      fireEvent.submit(currentInput.closest("form")!);
      await waitFor(() => {
        expect(screen.getByText("Wrong password")).toBeDefined();
      });
    });

    it("clears password fields on successful password update", async () => {
      const onUpdatePassword = vi.fn().mockResolvedValue(undefined);
      render(<UserProfileView {...makeProps({ onUpdatePassword })} />);
      const currentInput = screen.getByLabelText(
        USER_PROFILE_COPY.changePasswordCurrentLabel,
      );
      const newInput = screen.getByLabelText(
        USER_PROFILE_COPY.changePasswordNewLabel,
      );
      fireEvent.change(currentInput, { target: { value: "oldPass" } });
      fireEvent.change(newInput, { target: { value: "newPass" } });
      fireEvent.submit(currentInput.closest("form")!);
      await waitFor(() => {
        expect((currentInput as HTMLInputElement).value).toBe("");
        expect((newInput as HTMLInputElement).value).toBe("");
      });
    });

    it("does not clear password fields on failed password update", async () => {
      const onUpdatePassword = vi
        .fn()
        .mockRejectedValue(new Error("Wrong password"));
      render(<UserProfileView {...makeProps({ onUpdatePassword })} />);
      const currentInput = screen.getByLabelText(
        USER_PROFILE_COPY.changePasswordCurrentLabel,
      );
      const newInput = screen.getByLabelText(
        USER_PROFILE_COPY.changePasswordNewLabel,
      );
      fireEvent.change(currentInput, { target: { value: "oldPass" } });
      fireEvent.change(newInput, { target: { value: "newPass" } });
      fireEvent.submit(currentInput.closest("form")!);
      await waitFor(() => {
        expect(screen.getByText("Wrong password")).toBeDefined();
      });
      expect((currentInput as HTMLInputElement).value).toBe("oldPass");
      expect((newInput as HTMLInputElement).value).toBe("newPass");
    });

    it("uses the generic error message for non-Error rejections", async () => {
      const onUpdateEmail = vi.fn().mockRejectedValue("raw string error");
      render(<UserProfileView {...makeProps({ onUpdateEmail })} />);
      const input = screen.getByLabelText(USER_PROFILE_COPY.changeEmailLabel);
      fireEvent.submit(input.closest("form")!);
      await waitFor(() => {
        expect(screen.getByText(USER_PROFILE_COPY.genericError)).toBeDefined();
      });
    });
  });
});
