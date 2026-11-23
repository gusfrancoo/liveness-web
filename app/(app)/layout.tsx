import type { ReactNode } from "react";

import { AppShell } from "@/components/layouts/app-shell";
import { ProtectedRoute } from "@/modules/auth/protected-route";

export default function ApplicationLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}
