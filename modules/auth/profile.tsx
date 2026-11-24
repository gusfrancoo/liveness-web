"use client";

import { LockKeyhole, ScanFace, UserRound } from "lucide-react";
import { useState } from "react";

import { ContentCard } from "@/components/shared/content-card";
import { PageHeader } from "@/components/shared/page-header";
import { useAuth } from "@/modules/auth/auth-provider";
import { ProfileDetails } from "@/modules/auth/partials/profile-details";

const profileSections = [
  { id: "details", label: "Dados do perfil", icon: UserRound },
  { id: "password", label: "Trocar senha", icon: LockKeyhole },
  { id: "face", label: "Coleta facial", icon: ScanFace },
] as const;

type ProfileSection = (typeof profileSections)[number]["id"];

export default function Profile() {
  const { user } = useAuth();
  const [currentSection, setCurrentSection] = useState<ProfileSection>("details");

  if (!user) {
    return null;
  }

  return (
    <div>
      <PageHeader
        title="Meu perfil"
        description="Consulte seus dados pessoais e as opções de segurança da sua conta."
      />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(200px,1fr)_minmax(0,3fr)]">
        <aside className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
          <nav aria-label="Opções do perfil" className="flex flex-col gap-2">
            {profileSections.map(({ id, label, icon: Icon }) => {
              const isCurrent = currentSection === id;

              return (
                <button
                  key={id}
                  aria-controls="profile-section"
                  aria-current={isCurrent ? "true" : undefined}
                  className={`flex min-h-10 w-full items-center gap-3 rounded-md px-4 py-2 text-left text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
                    isCurrent
                      ? "bg-blue-50 text-blue-700"
                      : "bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                  id={`profile-option-${id}`}
                  onClick={() => setCurrentSection(id)}
                  type="button"
                >
                  <Icon aria-hidden="true" className="size-[18px] shrink-0" />
                  <span className="min-w-0 break-words">{label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <div
          aria-labelledby={`profile-option-${currentSection}`}
          className="min-w-0"
          id="profile-section"
          role="region"
        >
          {currentSection === "details" && <ProfileDetails user={user} />}
          {currentSection === "password" && (
            <ContentCard title="Trocar senha">
              <p className="text-sm leading-6 text-slate-600">
                A troca de senha será disponibilizada em uma próxima etapa.
              </p>
            </ContentCard>
          )}
          {currentSection === "face" && (
            <ContentCard title="Coleta facial">
              <p className="text-sm leading-6 text-slate-600">
                A coleta da sua face será disponibilizada em uma próxima etapa.
              </p>
            </ContentCard>
          )}
        </div>
      </div>
    </div>
  );
}
