"use client";

import { Button } from "@heroui/react";

import { getApiErrorMessage } from "@/lib/http/api-error";
import { useAuth } from "@/modules/auth/auth-provider";

export function SessionFeedback() {
  const { error, isLoading, retryProfile, signOut } = useAuth();

  if (isLoading || !error) {
    return (
      <p role="status" className="text-sm text-slate-600">
        Carregando perfil…
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <p role="alert" className="text-sm text-red-700">
        {error instanceof Error ? error.message : getApiErrorMessage(error)}
      </p>
      <div className="flex flex-wrap gap-3">
        <Button onPress={retryProfile}>Tentar novamente</Button>
        <Button variant="secondary" onPress={signOut}>
          Voltar ao login
        </Button>
      </div>
    </div>
  );
}
