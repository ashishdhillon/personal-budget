import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PAGE_BREADCRUMB_COPY } from "@/components/breadcrumb/PageBreadcrumb";
import { PROFILE_SETTINGS_COPY } from "@/components/profile/copy";
import { DATA_BACKUP_COPY } from "@/components/profile/DataBackupCard/DataBackupCard.copy";
import { ProfileSettingsView } from "@/components/profile/ProfileSettingsView";

afterEach(cleanup);

function makeProps(
  overrides: Partial<Parameters<typeof ProfileSettingsView>[0]> = {},
) {
  return {
    displayName: "Reed Martz",
    email: "reed@example.com",
    initials: "RM",
    onExportData: vi.fn(() => Promise.resolve("export.json")),
    onRestoreData: vi.fn(() => Promise.resolve()),
    onSignOut: vi.fn(),
    ...overrides,
  };
}

describe("ProfileSettingsView", () => {
  it("has a breadcrumb back to the dashboard", () => {
    render(<ProfileSettingsView {...makeProps()} />);
    expect(
      screen.getByRole("navigation", { name: PAGE_BREADCRUMB_COPY.navLabel })
        .textContent,
    ).toBe(
      `${PAGE_BREADCRUMB_COPY.dashboard} / ${PROFILE_SETTINGS_COPY.title}`,
    );
  });

  describe("renders the page header", () => {
    it("shows the Profile title", () => {
      render(<ProfileSettingsView {...makeProps()} />);
      expect(
        screen.getByRole("heading", {
          level: 1,
          name: PROFILE_SETTINGS_COPY.title,
        }),
      ).toBeDefined();
    });
  });

  describe("renders the identity row", () => {
    it("shows the user's display name", () => {
      render(
        <ProfileSettingsView {...makeProps({ displayName: "Jane Smith" })} />,
      );
      expect(screen.getByText("Jane Smith")).toBeDefined();
    });

    it("shows the user's email", () => {
      render(
        <ProfileSettingsView {...makeProps({ email: "jane@example.com" })} />,
      );
      expect(screen.getByText("jane@example.com")).toBeDefined();
    });

    it("shows the avatar initials", () => {
      render(<ProfileSettingsView {...makeProps({ initials: "JS" })} />);
      expect(screen.getByText("JS")).toBeDefined();
    });
  });

  describe("Export interaction", () => {
    it("calls onExportData when Export my data is clicked", () => {
      const onExportData = vi.fn(() => Promise.resolve("export.json"));
      render(<ProfileSettingsView {...makeProps({ onExportData })} />);
      fireEvent.click(
        screen.getByRole("button", { name: DATA_BACKUP_COPY.exportButton }),
      );
      expect(onExportData).toHaveBeenCalledOnce();
    });
  });

  describe("Sign out interaction", () => {
    it("calls onSignOut when Sign Out is clicked", () => {
      const onSignOut = vi.fn();
      render(<ProfileSettingsView {...makeProps({ onSignOut })} />);
      fireEvent.click(
        screen.getByRole("button", {
          name: PROFILE_SETTINGS_COPY.signOutButton,
        }),
      );
      expect(onSignOut).toHaveBeenCalledOnce();
    });
  });
});
