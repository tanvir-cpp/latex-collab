"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  use,
  useCallback,
  useMemo,
  type ReactNode,
} from "react";
import useSWR, { useSWRConfig } from "swr";
import { api, ApiError } from "@/lib/api";
import type { User } from "@/types";

interface AuthState {
  user: User | undefined;
  isLoading: boolean;
  error: unknown;
  setUser: (user: User) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { mutate: mutateAll } = useSWRConfig();
  const { data, error, isLoading, mutate } = useSWR("/auth/me", loadUser);

  const setUser = useCallback(
    async (user: User) => {
      await mutate(user, { revalidate: false });
    },
    [mutate],
  );

  const logout = useCallback(async () => {
    await api.post("/auth/logout");
    await mutateAll(() => true, undefined, { revalidate: false });
    router.replace("/login");
  }, [mutateAll, router]);

  const value = useMemo(
    () => ({ user: data ?? undefined, error, isLoading, setUser, logout }),
    [data, error, isLoading, setUser, logout],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

async function loadUser(path: string) {
  try {
    return await api.get<User>(path);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null;
    }
    throw error;
  }
}

export function useAuth() {
  const state = use(AuthContext);
  if (!state) {
    throw new Error("useAuth needs an AuthProvider");
  }
  return state;
}
