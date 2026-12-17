"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import { createContext, useEffect, useState } from "react";

import { getClientAuth } from "@/lib/firebase/client";
import { setUnreadableRecordsUser } from "@/lib/firebase/schema/unreadable-records";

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

  useEffect(() => {
    return onAuthStateChanged(getClientAuth(), (nextUser) => {
      setUnreadableRecordsUser(nextUser?.uid);
      setUser(nextUser);
      setLoading(false);
    });
  }, []);

  return (
    <AuthProviderView user={user} loading={loading}>
      {children}
    </AuthProviderView>
  );
}
