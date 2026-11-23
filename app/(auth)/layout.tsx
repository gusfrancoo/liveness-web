import type { ReactNode } from "react";

import { AuthLayout } from "@/components/layouts/auth";

export default function Auth({ children }: { children: ReactNode }) {
  return <AuthLayout>{children}</AuthLayout>;
}
