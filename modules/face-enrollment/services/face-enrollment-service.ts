import { apiClient } from "@/lib/http/api-client";
import { getApiStatus } from "@/lib/http/api-error";
import { isFaceOperation, type FaceOperation } from "./face-operation-contract";

export type SendFacePhotoRequest = {
  photo: Blob;
  signal: AbortSignal;
  requestKey: string;
};

export async function sendFacePhoto({
  photo,
  signal,
  requestKey,
}: SendFacePhotoRequest): Promise<FaceOperation> {
  const form = new FormData();
  form.append("selfie", photo, "selfie.jpg");

  const { data } = await apiClient.post<unknown>("/users/me/face", form, {
    signal,
    timeout: 30_000,
    headers: { "Idempotency-Key": requestKey },
  });

  if (!isFaceOperation(data)) throw new Error("Resposta de processamento inválida.");
  return data;
}

export async function getLatestFaceOperation(signal: AbortSignal): Promise<FaceOperation | null> {
  try {
    const { data } = await apiClient.get<unknown>("/users/me/face/operations/latest", { signal });
    if (!isFaceOperation(data)) throw new Error("Resposta de processamento inválida.");
    return data;
  } catch (error: unknown) {
    if (getApiStatus(error) === 404) return null;
    throw error;
  }
}
