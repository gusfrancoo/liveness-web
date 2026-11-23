"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { getApiStatus } from "@/lib/http/api-error";
import {
  getProfile,
  type LoginResponse,
  type UserResponse,
} from "@/modules/auth/services/auth-service";

type Session = {
  id: string;
  accessToken: string;
  expiresAt: number;
};

type AuthContextValue = {
  hasSession: boolean;
  user: UserResponse | undefined;
  isLoading: boolean;
  error: unknown;
  sessionExpired: boolean;
  startSession: (response: LoginResponse) => void;
  signOut: () => void;
  retryProfile: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const authQueryKey = ["auth", "profile"] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  const endSession = useCallback(
    (expired: boolean) => {
      setSession(null);
      setSessionExpired(expired);
      void queryClient.cancelQueries({ queryKey: authQueryKey });
      queryClient.removeQueries({ queryKey: authQueryKey });
    },
    [queryClient],
  );

  const profile = useQuery({
    queryKey: [...authQueryKey, session?.id ?? null],
    queryFn: async ({ signal }) => {
      if (!session) {
        throw new Error("Sessão ausente.");
      }

      try {
        return await getProfile(session.accessToken, signal);
      } catch (error: unknown) {
        if (!signal.aborted && getApiStatus(error) === 401) {
          endSession(true);
        }

        throw error;
      }
    },
    enabled: session !== null,
    retry: false,
    gcTime: 0,
  });

  useEffect(() => {
    if (!session) {
      return;
    }

    const checkExpiration = () => {
      if (Date.now() >= session.expiresAt) {
        endSession(true);
      }
    };
    const timeout = window.setTimeout(
      checkExpiration,
      Math.max(0, session.expiresAt - Date.now()),
    );

    window.addEventListener("focus", checkExpiration);
    document.addEventListener("visibilitychange", checkExpiration);

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("focus", checkExpiration);
      document.removeEventListener("visibilitychange", checkExpiration);
    };
  }, [session, endSession]);

  const startSession = (response: LoginResponse) => {
    setSessionExpired(false);
    setSession({
      id: crypto.randomUUID(),
      accessToken: response.accessToken,
      expiresAt: Date.now() + response.expiresIn * 1_000,
    });
  };

  return (
    <AuthContext.Provider
      value={{
        hasSession: session !== null,
        user: profile.data,
        isLoading: session !== null && (profile.isPending || profile.isFetching),
        error: profile.error,
        sessionExpired,
        startSession,
        signOut: () => endSession(false),
        retryProfile: () => {
          void profile.refetch();
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  }

  return context;
}
