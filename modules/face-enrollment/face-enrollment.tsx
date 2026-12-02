"use client";

import { Button } from "@heroui/react";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { ContentCard } from "@/components/shared/content-card";
import { getApiStatus } from "@/lib/http/api-error";
import { useAuth } from "@/modules/auth/auth-provider";
import { sendFacePhoto } from "@/modules/face-enrollment/services/face-enrollment-service";
import { usePhotoCapture } from "@/modules/face-enrollment/use-photo-capture";

function getSendError(error: unknown) {
  switch (getApiStatus(error)) {
    case 400:
    case 422:
      return "A foto não foi aceita. Verifique o enquadramento e tire outra foto.";
    case 401:
      return "Sua sessão não foi aceita. Entre novamente para enviar a foto.";
    case 403:
      return "Sua conta não tem permissão para enviar a foto.";
    case 413:
      return "A foto excede o tamanho aceito pela API.";
    case 415:
      return "O formato da foto não foi aceito. Tire outra foto e tente novamente.";
    case 503:
      return "O serviço de processamento facial está indisponível. Tente novamente mais tarde.";
    case 504:
      return "O processamento excedeu o tempo de resposta. Confira se o cadastro foi concluído antes de reenviar a foto.";
    default:
      return "Não foi possível confirmar o cadastro. Confira se ele foi concluído antes de tentar novamente.";
  }
}

export function FaceEnrollment() {
  const { hasSession, user, retryProfile } = useAuth();
  const canRegister = Boolean(user?.permissions.includes("faces:register"));
  const { videoRef, photo, previewUrl, error, isStarting, isReady, startCamera: openCamera, stopCamera, capturePhoto, markReady } = usePhotoCapture();
  const requestRef = useRef<AbortController | null>(null);
  const mutation = useMutation({
    mutationFn: sendFacePhoto,
    retry: false,
    gcTime: 0,
    onError: (error) => {
      if (getApiStatus(error) === 401) retryProfile();
    },
  });

  useEffect(() => () => requestRef.current?.abort(), []);

  function startCamera() {
    mutation.reset();
    void openCamera();
  }

  function sendPhoto() {
    if (!hasSession || !canRegister || !photo || mutation.isPending || mutation.isSuccess) return;
    const controller = new AbortController();
    requestRef.current = controller;
    mutation.mutate({ photo, signal: controller.signal });
  }

  return (
    <ContentCard title="Coleta facial">
      <div className="space-y-4">
        <p className="text-sm leading-6 text-slate-600">
          Posicione apenas seu rosto na câmera, em um ambiente iluminado. Tire uma
          foto e confira a imagem antes de enviá-la para o cadastro facial.
        </p>
        <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-100">
          <video
            ref={videoRef}
            aria-label="Prévia da câmera"
            autoPlay
            className={`h-full w-full object-contain ${photo ? "hidden" : ""}`}
            muted
            onLoadedData={markReady}
            playsInline
          />
          {previewUrl && (
            // A imagem é um blob local, sem processamento ou upload automático.
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="Foto capturada para revisão" className="h-full w-full object-contain" src={previewUrl} />
          )}
          {!photo && !isReady && (
            <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-slate-600" role="status">
              {isStarting ? "Abrindo câmera…" : "Abra a câmera para tirar sua foto."}
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-3 [&>button]:w-full sm:[&>button]:w-auto">
          {photo ? (
            <>
              <Button isDisabled={mutation.isPending} onPress={startCamera} variant="secondary">
                Tirar outra foto
              </Button>
              <Button isDisabled={!hasSession || !canRegister || mutation.isPending || mutation.isSuccess} onPress={sendPhoto}>
                {mutation.isPending ? "Enviando foto…" : "Enviar foto"}
              </Button>
            </>
          ) : (
            <>
              {!isReady && !isStarting && <Button onPress={startCamera}>Abrir câmera</Button>}
              {isReady && <Button onPress={() => void capturePhoto()}>Tirar foto</Button>}
              {(isReady || isStarting) && (
                <Button onPress={stopCamera} variant="secondary">Fechar câmera</Button>
              )}
            </>
          )}
        </div>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
        {mutation.isError && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{getSendError(mutation.error)}</p>}
        {mutation.isSuccess && (
          <div className="space-y-1 rounded-lg bg-blue-50 p-3 text-sm text-blue-800" role="status">
            <p>Cadastro facial concluído.</p>
            <p className="break-all">Identificador: {mutation.data.identifier}</p>
          </div>
        )}
        {!canRegister && (
          <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800" role="status">
            Sua conta não tem permissão para cadastrar a face.
          </p>
        )}
        <p className="text-sm leading-6 text-slate-500">
          A foto só será enviada ao confirmar em Enviar foto. Esta coleta usa uma foto simples, sem prova de vida.
        </p>
      </div>
    </ContentCard>
  );
}
