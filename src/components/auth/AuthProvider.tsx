"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import { usePathname } from "next/navigation";
import { createContext, useEffect, useState } from "react";

import { isPublicPath } from "@/lib/auth/public-paths";
import { getClientAuth } from "@/lib/firebase/client";
import { isSharedSignInEnabled } from "@/services/shared-sign-in";

import { useSharedSignIn } from "./use-shared-sign-in";

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
});

export interface AuthProviderViewProps {
  user: User | null;
  loading: boolean;
  children: React.ReactNode;
}

export function AuthProviderView({
  user,
  loading,
  children,
}: AuthProviderViewProps) {
  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const isReloading = useSharedSignIn(pathname);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(getClientAuth(), (nextUser) => {
      setUser(nextUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  // Where sign-in is shared, a protected page with no user yet is still waiting
  // for the cookie exchange, not signed out.
  const isRestoring =
    !user && !isPublicPath(pathname) && isSharedSignInEnabled();

  return (
    <AuthProviderView
      user={user}
      loading={loading || isReloading || isRestoring}
    >
      {children}
    </AuthProviderView>
  );
}
