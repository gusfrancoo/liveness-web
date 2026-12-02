import "server-only";

import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { getApiStatus } from "@/lib/http/api-error";
import { serverApiClient } from "@/lib/http/server-api-client";
import type { UserResponse } from "@/modules/auth/services/auth-service";

class AuthServiceUnavailable extends CredentialsSignin {
  code = "service_unavailable";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt", maxAge: 2 * 60 * 60 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        if (typeof credentials.email !== "string" || typeof credentials.password !== "string") return null;
        try {
          const { data } = await serverApiClient.post<unknown>("/auth/login", {
            email: credentials.email,
            password: credentials.password,
          });
          if (typeof data !== "object" || data === null ||
              !("accessToken" in data) || typeof data.accessToken !== "string" ||
              !("tokenType" in data) || data.tokenType !== "Bearer" ||
              !("expiresIn" in data) || typeof data.expiresIn !== "number" ||
              !Number.isFinite(data.expiresIn) || data.expiresIn <= 0) {
            throw new AuthServiceUnavailable();
          }
          const { data: profile } = await serverApiClient.get<UserResponse>("/users/me", {
            headers: { Authorization: `Bearer ${data.accessToken}` },
          });
          return {
            id: profile.id,
            name: profile.name,
            email: profile.email,
            profile,
            accessToken: data.accessToken,
            accessTokenExpiresAt: Date.now() + data.expiresIn * 1_000,
          };
        } catch (error: unknown) {
          if (getApiStatus(error) === 401) return null;
          throw new AuthServiceUnavailable();
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.accessToken = user.accessToken;
        token.accessTokenExpiresAt = user.accessTokenExpiresAt;
        token.profile = user.profile;
        return token;
      }
      if (!token.accessToken || !token.profile || !token.accessTokenExpiresAt ||
          Date.now() >= token.accessTokenExpiresAt) return null;

      try {
        const { data: profile } = await serverApiClient.get<UserResponse>("/users/me", {
          headers: { Authorization: `Bearer ${token.accessToken}` },
        });
        token.profile = profile;
        delete token.sessionError;
      } catch (error: unknown) {
        const status = getApiStatus(error);
        if (status === 401) return null;
        token.sessionError = status === 403 ? "Forbidden" : "Unavailable";
      }
      return token;
    },
    session({ session, token }) {
      // O JWT Java fica apenas no cookie criptografado do Auth.js, nunca na sessão pública.
      return {
        ...session,
        user: token.profile ?? session.user,
        expiresAt: token.accessTokenExpiresAt ?? 0,
        error: token.sessionError,
      };
    },
  },
});
