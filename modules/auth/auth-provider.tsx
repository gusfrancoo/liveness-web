"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import { logout, type UserResponse } from "@/modules/auth/services/auth-service";

type AuthContextValue = {
  hasSession: boolean;
  user: UserResponse | undefined;
  isLoading: boolean;
  error: unknown;
  sessionExpired: boolean;
  startSession: () => void;
  signOut: () => void;
  retryProfile: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const sessionErrors = {
  Forbidden: new Error("Sua conta não tem permissão para consultar o perfil."),
  Unavailable: new Error("Não foi possível consultar seu perfil na API. Tente novamente."),
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data: session, status, update } = useSession();
  const [sessionExpired, setSessionExpired] = useState(false);
  const [refreshError, setRefreshError] = useState<Error | null>(null);
  const updateRef = useRef(update);
  const refreshingRef = useRef(false);
  const endingSessionRef = useRef(false);
  const expiredAtRef = useRef<number | null>(null);
  const logoutMutation = useMutation({
    mutationFn: logout,
    retry: false,
    onSuccess: async () => {
      await queryClient.cancelQueries();
      queryClient.removeQueries();
    },
  });
  const { mutate: requestLogout, reset: resetLogout } = logoutMutation;
  const expiresAt = session?.expiresAt;

  useEffect(() => {
    updateRef.current = update;
  }, [update]);

  const endSession = useCallback((expired: boolean) => {
    if (endingSessionRef.current) return;
    endingSessionRef.current = true;
    setSessionExpired(expired);
    setRefreshError(null);
    requestLogout(undefined, {
      onSettled: () => { endingSessionRef.current = false; },
    });
  }, [requestLogout]);

  const retryProfile = useCallback(() => {
    if (refreshingRef.current || endingSessionRef.current) return;
    refreshingRef.current = true;
    resetLogout();
    setRefreshError(null);
    void updateRef.current()
      .then((updatedSession) => {
        // update() não limpa a sessão anterior quando recebe null.
        if (updatedSession === null) endSession(true);
      })
      .catch(() => setRefreshError(new Error("Não foi possível atualizar seu perfil. Tente novamente.")))
      .finally(() => { refreshingRef.current = false; });
  }, [endSession, resetLogout]);

  useEffect(() => {
    if (!expiresAt) return;
    const checkExpiration = () => {
      if (Date.now() >= expiresAt && expiredAtRef.current !== expiresAt) {
        expiredAtRef.current = expiresAt;
        endSession(true);
      }
    };
    const timeout = window.setTimeout(checkExpiration, Math.max(0, expiresAt - Date.now()));
    window.addEventListener("focus", checkExpiration);
    document.addEventListener("visibilitychange", checkExpiration);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("focus", checkExpiration);
      document.removeEventListener("visibilitychange", checkExpiration);
    };
  }, [expiresAt, endSession]);

  return (
    <AuthContext.Provider value={{
      hasSession: Boolean(session) && !sessionExpired,
      user: session?.error ? undefined : session?.user,
      isLoading: (!session && status === "loading") || logoutMutation.isPending,
      error: logoutMutation.error ?? refreshError ?? (session?.error ? sessionErrors[session.error] : null),
      sessionExpired,
      startSession: () => {
        setSessionExpired(false);
        setRefreshError(null);
        expiredAtRef.current = null;
        resetLogout();
      },
      signOut: () => {
        endSession(false);
      },
      retryProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  return context;
}
