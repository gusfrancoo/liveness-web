import { ContentCard } from "@/components/shared/content-card";
import { PageHeader } from "@/components/shared/page-header";

export default function HomePage() {
  return (
    <div>
      <PageHeader title="Visão geral" description="Acompanhe os módulos disponíveis no workspace." />
      <ContentCard title="Workspace">
        <p className="text-sm leading-6 text-slate-500">
          Os módulos e indicadores do CRM serão construídos nas próximas etapas.
          O Face Privacy já está disponível no menu Laboratório.
        </p>
      </ContentCard>
    </div>
  );
}
