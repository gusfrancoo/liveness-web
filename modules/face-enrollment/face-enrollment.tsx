"use client";

import { Button } from "@heroui/react";
import { BadgeCheck, CircleHelp, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ContentCard } from "@/components/shared/content-card";
import { getApiStatus } from "@/lib/http/api-error";
import { useAuth } from "@/modules/auth/auth-provider";
import { useFaceProcessing } from "@/modules/face-enrollment/use-face-processing";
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
    case 409:
      return "Já existe um cadastro em acompanhamento. Consulte o andamento abaixo.";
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
  const requestKeyRef = useRef<string | null>(null);
  const refreshedOperationRef = useRef<string | null>(null);
  const [captureSession, setCaptureSession] = useState<{ previousOperationId: string | null } | null>(null);
  const { mutation, operationQuery, operation, processing, unknown, autoPaused, canSend } =
    useFaceProcessing(user?.id, hasSession && canRegister, retryProfile);
  const busy = mutation.isPending || processing;
  const collected = Boolean(user?.faceCollected || operation?.status === "COMPLETED");
  const collecting = captureSession !== null && captureSession.previousOperationId === (operation?.operationId ?? null);
  const checking = canRegister && operationQuery.isPending;
  const statusView = mutation.isPending
    ? { icon: LoaderCircle, title: "Enviando foto", description: "Estamos enviando sua foto para iniciar o cadastro facial.", loading: true }
    : processing
      ? {
        icon: LoaderCircle,
        title: "Coleta em processamento",
        description: operation?.status === "PENDING"
          ? "Sua foto foi recebida e está aguardando processamento. Você pode sair desta tela e acompanhar ao voltar."
          : "Estamos processando sua foto. Você pode sair desta tela e acompanhar o resultado ao voltar.",
        loading: true,
      }
      : unknown && !collecting
        ? { icon: CircleHelp, title: "Não foi possível confirmar a coleta", description: "O resultado da tentativa anterior não pôde ser confirmado. Refaça a coleta para tirar e enviar uma nova foto.", loading: false }
        : checking
          ? { icon: LoaderCircle, title: "Consultando cadastro", description: "Estamos consultando o status do seu cadastro facial.", loading: true }
          : collected && !collecting
            ? { icon: BadgeCheck, title: "Coleta concluída", description: "Sua face foi coletada e cadastrada com sucesso.", loading: false }
            : null;
  const showStatus = statusView !== null;

  useEffect(() => {
    if (showStatus && (isReady || isStarting)) stopCamera();
  }, [showStatus, isReady, isStarting, stopCamera]);

  useEffect(() => {
    if (operation?.status !== "COMPLETED" || user?.faceCollected || refreshedOperationRef.current === operation.operationId) return;
    refreshedOperationRef.current = operation.operationId;
    retryProfile();
  }, [operation?.operationId, operation?.status, user?.faceCollected, retryProfile]);

  useEffect(() => () => requestRef.current?.abort(), []);

  function startCamera() {
    setCaptureSession({ previousOperationId: operation?.operationId ?? null });
    requestKeyRef.current = null;
    mutation.reset();
    void openCamera();
  }

  function closeCamera() {
    stopCamera();
    setCaptureSession(null);
  }

  function sendPhoto() {
    if (!canSend || !photo || mutation.isSuccess) return;
    const controller = new AbortController();
    requestRef.current = controller;
    requestKeyRef.current ??= crypto.randomUUID();
    mutation.mutate({ photo, signal: controller.signal, requestKey: requestKeyRef.current });
  }

  return (
    <ContentCard title="Coleta facial">
      <div className="space-y-3">
        {statusView ? (
          <div className="flex min-h-44 flex-col items-center justify-center px-2 py-4 text-center sm:px-4 sm:py-5" role="status">
            <div className={`mb-3 flex size-12 items-center justify-center rounded-xl ${unknown ? "bg-amber-50 text-amber-600" : "bg-blue-50 text-blue-600"}`}>
              <statusView.icon aria-hidden="true" className={`size-6 ${statusView.loading ? "motion-safe:animate-spin" : ""}`} strokeWidth={1.75} />
            </div>
            <h3 className="text-lg font-semibold text-slate-900">{statusView.title}</h3>
            <p className="mt-1 max-w-md text-sm leading-5 text-slate-600">{statusView.description}</p>
            {collected && !busy && !unknown && !checking && operation?.identifier && (
              <p className="mt-3 max-w-full text-xs leading-5 text-slate-500">
                Identificador do cadastro
                <span className="mt-1 block break-all font-mono">{operation.identifier}</span>
              </p>
            )}
            {(collected || unknown) && !busy && !checking && (
              <Button className="mt-4" isDisabled={!canSend} onPress={startCamera}>
                {unknown ? "Refazer coleta" : "Coletar novamente"}
              </Button>
            )}
          </div>
        ) : (
          <>
            <p className="text-sm leading-5 text-slate-600">
              Centralize o rosto em um ambiente iluminado e confira a foto antes de enviar.
            </p>
            <div className={`relative mx-auto aspect-video max-h-[28dvh] w-full max-w-md overflow-hidden rounded-lg bg-slate-100 ${isStarting || isReady || photo ? "" : "hidden"}`}>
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
            <div className="flex flex-wrap justify-center gap-2">
              {photo ? (
                <>
                  <Button isDisabled={busy} onPress={startCamera} variant="secondary">
                    Tirar outra foto
                  </Button>
                  <Button isDisabled={!canSend || mutation.isSuccess} onPress={sendPhoto}>
                    {mutation.isPending ? "Enviando foto…" : "Enviar foto"}
                  </Button>
                </>
              ) : (
                <>
                  {!isReady && !isStarting && <Button isDisabled={!canSend} onPress={startCamera}>Abrir câmera</Button>}
                  {isReady && <Button onPress={() => void capturePhoto()}>Tirar foto</Button>}
                  {(isReady || isStarting) && (
                    <Button onPress={closeCamera} variant="secondary">Fechar câmera</Button>
                  )}
                </>
              )}
            </div>
            {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
            <p className="text-sm leading-5 text-slate-500">
              A foto só é enviada ao confirmar. Sem prova de vida.
            </p>
          </>
        )}
        {mutation.isError && !processing && (!collected || collecting) && (!unknown || collecting) && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">{getSendError(mutation.error)}</p>}
        {operation?.status === "FAILED" && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
            {operation.errorCode === "FACE_PERMISSION_REVOKED"
              ? "O cadastro foi interrompido porque sua conta não tem mais permissão para cadastrar a face."
              : "A foto não foi aceita no processamento. Tire outra foto e tente novamente."}
          </p>
        )}
        {(operationQuery.isError || autoPaused) && (
          <div className="space-y-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="status">
            <p>{autoPaused
              ? "O acompanhamento automático foi pausado. Isso não cancela o processamento."
              : "Não foi possível atualizar o andamento. Isso não significa que o cadastro falhou."}</p>
            <Button isDisabled={operationQuery.isFetching} onPress={() => void operationQuery.refetch()} variant="secondary">
              Consultar novamente
            </Button>
          </div>
        )}
        {!canRegister && !collected && (
          <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800" role="status">
            Sua conta não tem permissão para cadastrar a face.
          </p>
        )}
      </div>
    </ContentCard>
  );
}
