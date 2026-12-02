import "server-only";

import axios from "axios";
import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";

import { getApiStatus } from "@/lib/http/api-error";
import { serverApiClient } from "@/lib/http/server-api-client";
import { isFaceOperation } from "./face-operation-contract";

const maxPhotoSize = 5 * 1024 * 1024;

function json(body: unknown, status: number, requestId?: string) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...(requestId ? { "X-Request-Id": requestId } : {}),
    },
  });
}

async function authenticate(request: Request, requireOrigin: boolean) {
  const authUrl = new URL(process.env.AUTH_URL || process.env.NEXTAUTH_URL || request.url);
  if ((requireOrigin && request.headers.get("origin") !== authUrl.origin) || request.headers.get("sec-fetch-site") === "cross-site") {
    return json({ message: "Origem não permitida." }, 403);
  }

  // getToken lê a sessão criptografada do Auth.js sem expor o JWT na sessão pública.
  const token = await getToken({
    req: { headers: new Headers({ cookie: request.headers.get("cookie") ?? "" }) },
    secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
    secureCookie: authUrl.protocol === "https:",
  });
  if (!token?.accessToken || !token.accessTokenExpiresAt || Date.now() >= token.accessTokenExpiresAt) {
    return json({ message: "Sessão ausente ou expirada." }, 401);
  }

  return token.accessToken;
}

function upstreamError(error: unknown) {
  const upstreamStatus = getApiStatus(error);
  const status = upstreamStatus && [400, 401, 403, 404, 409, 413, 415, 422, 502, 503, 504].includes(upstreamStatus)
    ? upstreamStatus
    : axios.isAxiosError(error) && error.code === "ECONNABORTED" ? 504 : 502;
  const requestId: unknown = axios.isAxiosError(error) ? error.response?.headers["x-request-id"] : undefined;
  return json({ message: "Não foi possível consultar ou registrar o processamento facial." }, status,
    typeof requestId === "string" ? requestId : undefined);
}

export async function enrollFace(request: Request) {
  const accessToken = await authenticate(request, true);
  if (accessToken instanceof NextResponse) return accessToken;

  const requestKey = request.headers.get("idempotency-key");
  if (requestKey && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestKey)) {
    return json({ message: "Identificador de envio inválido." }, 400);
  }

  if (Number(request.headers.get("content-length")) > 6 * 1024 * 1024) {
    return json({ message: "A foto deve ter no máximo 5 MB." }, 413);
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json({ message: "Envie uma foto em multipart/form-data." }, 400);
  }
  const selfie = form.get("selfie");
  if (!(selfie instanceof File) || !selfie.size || form.getAll("selfie").length !== 1) {
    return json({ message: "Envie uma foto não vazia." }, 400);
  }
  if (selfie.size > maxPhotoSize) return json({ message: "A foto deve ter no máximo 5 MB." }, 413);
  if (!["image/jpeg", "image/png"].includes(selfie.type)) {
    return json({ message: "Envie uma foto JPEG ou PNG." }, 415);
  }

  const upload = new FormData();
  upload.append("selfie", selfie, selfie.type === "image/png" ? "selfie.png" : "selfie.jpg");
  try {
    const { data, status, headers } = await serverApiClient.post<unknown>("/users/me/face", upload, {
      headers: { Authorization: `Bearer ${accessToken}`, ...(requestKey ? { "Idempotency-Key": requestKey } : {}) },
      signal: request.signal,
      timeout: 20_000,
    });
    if (status !== 202 || !isFaceOperation(data)) {
      return json({ message: "A API retornou uma resposta de cadastro inválida." }, 502);
    }
    const requestId: unknown = headers["x-request-id"];
    return json(data, 202, typeof requestId === "string" ? requestId : undefined);
  } catch (error: unknown) {
    return upstreamError(error);
  }
}

export async function getFaceOperation(request: Request, operationId: string) {
  const accessToken = await authenticate(request, false);
  if (accessToken instanceof NextResponse) return accessToken;

  if (operationId !== "latest" && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(operationId)) {
    return json({ message: "Identificador de operação inválido." }, 400);
  }

  try {
    const { data, headers } = await serverApiClient.get<unknown>(`/users/me/face/operations/${operationId}`, {
      headers: { Authorization: `Bearer ${accessToken}` }, signal: request.signal,
    });
    if (!isFaceOperation(data)) return json({ message: "Resposta de processamento inválida." }, 502);
    const requestId: unknown = headers["x-request-id"];
    return json(data, 200, typeof requestId === "string" ? requestId : undefined);
  } catch (error: unknown) {
    return upstreamError(error);
  }
}
