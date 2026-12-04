"use client";

import { Avatar, Label, TextField } from "@heroui/react";
import { useEffect, useRef } from "react";

import { ContentCard } from "@/components/shared/content-card";
import { Input } from "@/components/shared/input";
import type { UserResponse } from "@/modules/auth/services/auth-service";
import { useAuth } from "@/modules/auth/auth-provider";

export function ProfileDetails({ user }: { user: UserResponse }) {
  const { retryProfile } = useAuth();
  const refreshedAccountRef = useRef<string | null>(null);

  // A coleta pode ter terminado enquanto esta secao estava fechada.
  useEffect(() => {
    if (user.faceCollected || refreshedAccountRef.current === user.id) return;
    refreshedAccountRef.current = user.id;
    retryProfile();
  }, [user.id, user.faceCollected, retryProfile]);

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <ContentCard title="Dados do perfil">
      <div className="space-y-4">
        <div className="flex justify-center">
          <Avatar className="size-14 bg-blue-100 text-xl font-semibold text-blue-700">
            <Avatar.Fallback>{initials}</Avatar.Fallback>
          </Avatar>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField className="min-w-0" isReadOnly name="name" value={user.name}>
            <Label>Nome completo</Label>
            <Input className="min-w-0 w-full" />
          </TextField>
          <TextField
            className="min-w-0"
            isReadOnly
            name="email"
            type="email"
            value={user.email}
          >
            <Label>Email</Label>
            <Input className="min-w-0 w-full" />
          </TextField>
        </div>

        <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 border-t border-slate-200 pt-3 text-sm">
          <dt className="text-slate-500">Perfil de acesso</dt>
          <dd className="min-w-0">
            {user.roles.length > 0 ? (
              <ul aria-label="Perfis da conta" className="flex flex-wrap gap-2">
                {user.roles.map((role) => (
                  <li
                    key={role}
                    className="max-w-full break-words rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-800"
                  >
                    {role === "ADMIN" ? "Administrador" : role}
                  </li>
                ))}
              </ul>
            ) : (
              <span className="text-slate-500">Nenhum perfil atribuído.</span>
            )}
          </dd>
          <dt className="text-slate-500">Coleta facial</dt>
          <dd className="min-w-0">
            <span className={`inline-block rounded-md px-2 py-1 text-xs font-medium ${user.faceCollected ? "bg-blue-50 text-blue-800" : "bg-slate-100 text-slate-600"}`}>
              {user.faceCollected ? "Face coletada" : "Face não coletada"}
            </span>
          </dd>
        </dl>
      </div>
    </ContentCard>
  );
}
