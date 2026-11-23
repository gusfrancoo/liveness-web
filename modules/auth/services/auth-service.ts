import { apiClient } from "@/lib/http/api-client";

export type LoginRequest = {
  email: string;
  password: string;
};

export type LoginResponse = {
  tokenType: "Bearer";
  accessToken: string;
  expiresIn: number;
};

export type UserResponse = {
  id: string;
  name: string;
  email: string;
  roles: string[];
  permissions: string[];
};

export async function login(request: LoginRequest): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>("/auth/login", request);

  return data;
}

export async function getProfile(
  accessToken: string,
  signal: AbortSignal,
): Promise<UserResponse> {
  const { data } = await apiClient.get<UserResponse>("/users/me", {
    signal,
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  return data;
}
