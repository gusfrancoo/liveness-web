import { signIn, signOut } from "next-auth/react";

export type LoginRequest = {
  email: string;
  password: string;
};

export type UserResponse = {
  id: string;
  name: string;
  email: string;
  roles: string[];
  faceCollected: boolean;
  permissions: string[];
};

export async function login(request: LoginRequest): Promise<void> {
  let response;
  try {
    response = await signIn("credentials", { ...request, redirect: false });
  } catch {
    throw new Error("Não foi possível conectar ao serviço de autenticação. Tente novamente.");
  }
  if (response?.error) {
    throw new Error(response.code === "credentials"
      ? "Email ou senha inválidos."
      : "Não foi possível autenticar agora. Verifique a disponibilidade da API.");
  }
  if (!response?.ok) throw new Error("Não foi possível concluir o login. Tente novamente.");
}

export async function logout(): Promise<void> {
  try {
    await signOut({ redirect: false });
  } catch {
    throw new Error("Não foi possível encerrar a sessão. Tente novamente.");
  }
}
