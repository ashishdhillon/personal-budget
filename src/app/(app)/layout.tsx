import type { ReactNode } from "react";

import { AppShellNav, UnreadableRecordsNotice } from "@/components/app-shell";

interface AppLayoutProps {
  children: ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <AppShellNav>
      <UnreadableRecordsNotice />
      {children}
    </AppShellNav>
  );
}
