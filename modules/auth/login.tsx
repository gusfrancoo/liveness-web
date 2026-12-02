"use client";

import { Button, Label } from "@heroui/react";
import { useMutation } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { ContentCard } from "@/components/shared/content-card";
import { Input } from "@/components/shared/input";
import { PageHeader } from "@/components/shared/page-header";
import { getApiErrorMessage } from "@/lib/http/api-error";
import { useAuth } from "@/modules/auth/auth-provider";
import { SessionFeedback } from "@/modules/auth/partials/session-feedback";
import { login } from "@/modules/auth/services/auth-service";

export default function Login() {
  const router = useRouter();
  const { hasSession, user, error, isLoading, sessionExpired, startSession } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const mutation = useMutation({
    mutationFn: login,
    gcTime: 0,
    onSuccess: () => {
      startSession();
      mutation.reset();
    },
  });

  useEffect(() => {
    if (hasSession && user && !error && !isLoading) {
      router.replace("/");
    }
  }, [hasSession, user, error, isLoading, router]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (mutation.isPending || hasSession || isLoading) {
      return;
    }

    const form = event.currentTarget;
    const fields = new FormData(form);

    mutation.mutate(
      {
        email: String(fields.get("email") ?? "").trim().toLowerCase(),
        password: String(fields.get("password") ?? ""),
      },
      {
        onSuccess: () => form.reset(),
      },
    );
  };

  return (
    <div className="w-full max-w-md">
      <PageHeader
        title="Login"
        description="Acesse sua conta para entrar no portfólio."
      />
      <ContentCard title="Acessar conta">
        {hasSession || isLoading || error ? (
          <SessionFeedback />
        ) : (
          <form className="space-y-5" onSubmit={handleSubmit}>
            {sessionExpired && (
              <p role="status" className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
                Sua sessão expirou. Entre novamente para continuar.
              </p>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                autoComplete="username"
                className="w-full"
                id="email"
                disabled={mutation.isPending}
                maxLength={254}
                name="email"
                required
                type="email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <div className="flex items-center gap-2">
                <Input
                  autoComplete="current-password"
                  className="min-w-0 flex-1"
                  id="password"
                  disabled={mutation.isPending}
                  maxLength={72}
                  name="password"
                  required
                  type={showPassword ? "text" : "password"}
                />
                <Button
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  aria-pressed={showPassword}
                  isIconOnly
                  onPress={() => setShowPassword((current) => !current)}
                  type="button"
                  variant="secondary"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </Button>
              </div>
            </div>
            {mutation.isError && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {mutation.error instanceof Error ? mutation.error.message : getApiErrorMessage(mutation.error)}
              </p>
            )}
            <Button className="w-full" isDisabled={mutation.isPending} type="submit">
              {mutation.isPending ? "Entrando…" : "Entrar"}
            </Button>
          </form>
        )}
      </ContentCard>
    </div>
  );
}
