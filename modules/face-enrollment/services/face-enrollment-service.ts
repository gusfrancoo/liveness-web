import { apiClient } from "@/lib/http/api-client";

export type SendFacePhotoRequest = {
  photo: Blob;
  signal: AbortSignal;
};

export type FaceEnrollmentResponse = {
  identifier: string;
};

export async function sendFacePhoto({
  photo,
  signal,
}: SendFacePhotoRequest): Promise<FaceEnrollmentResponse> {
  const form = new FormData();
  form.append("selfie", photo, "selfie.jpg");

  const { data } = await apiClient.post<FaceEnrollmentResponse>("/users/me/face", form, {
    signal,
    timeout: 90_000,
  });

  return data;
}
