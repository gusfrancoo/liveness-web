"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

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
  const logoutMutation = useMutation({
    mutationFn: logout,
    retry: false,
    onSuccess: async () => {
      await queryClient.cancelQueries();
      queryClient.removeQueries();
      setSessionExpired(false);
    },
  });
  const expiresAt = session?.expiresAt;

  useEffect(() => {
    if (!expiresAt) return;
    const checkExpiration = () => {
      if (Date.now() >= expiresAt) {
        setSessionExpired(true);
        void update();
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
  }, [expiresAt, update]);

  return (
    <AuthContext.Provider value={{
      hasSession: status === "authenticated" && !sessionExpired,
      user: session?.error ? undefined : session?.user,
      isLoading: status === "loading" || logoutMutation.isPending,
      error: logoutMutation.error ?? (session?.error ? sessionErrors[session.error] : null),
      sessionExpired,
      startSession: () => {
        setSessionExpired(false);
        logoutMutation.reset();
      },
      signOut: () => {
        if (!logoutMutation.isPending) logoutMutation.mutate();
      },
      retryProfile: () => {
        logoutMutation.reset();
        void update();
      },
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
