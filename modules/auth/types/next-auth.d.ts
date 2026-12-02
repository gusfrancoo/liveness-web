import type { UserResponse } from "@/modules/auth/services/auth-service";

type SessionError = "Forbidden" | "Unavailable";

declare module "next-auth" {
  interface Session {
    user: UserResponse;
    expiresAt: number;
    error?: SessionError;
  }

  interface User {
    accessToken?: string;
    accessTokenExpiresAt?: number;
    profile?: UserResponse;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    accessToken?: string;
    accessTokenExpiresAt?: number;
    profile?: UserResponse;
    sessionError?: SessionError;
  }
}
