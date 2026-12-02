"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

import { useAuth } from "@/modules/auth/auth-provider";
import { SessionFeedback } from "@/modules/auth/partials/session-feedback";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { hasSession, user, error, isLoading } = useAuth();

  useEffect(() => {
    if (!hasSession && !isLoading && !error) {
      router.replace("/login");
    }
  }, [hasSession, isLoading, error, router]);

  if (error || isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <SessionFeedback />
      </main>
    );
  }

  if (!hasSession) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <p role="status" className="text-sm text-slate-600">
          Redirecionando para o login…
        </p>
      </main>
    );
  }

  if (error || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <SessionFeedback />
      </main>
    );
  }

  return children;
}
