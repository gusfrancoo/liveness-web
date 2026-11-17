"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FacePrivacyProcessor } from "@/lib/vision/face-privacy-processor";

type Status = "idle" | "loading" | "ready" | "error";

export function useFacePrivacy() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const processorRef = useRef<FacePrivacyProcessor | null>(null);
  const loadingRef = useRef<Promise<FacePrivacyProcessor> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const urlRef = useRef<string | null>(null);
  const fileRef = useRef<File | null>(null);
  const operationRef = useRef(0);
  const pixelateRef = useRef(true);
  const [status, setStatus] = useState<Status>("idle");
  const [starting, setStarting] = useState(false);
  const [source, setSource] = useState<"webcam" | "file" | null>(null);
  const [fileName, setFileName] = useState("");
  const [faceCount, setFaceCount] = useState(0);
  const [error, setError] = useState("");
  const [pixelate, setPixelate] = useState(true);

  const stopMedia = useCallback(() => {
    processorRef.current?.stop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
      video.removeAttribute("src");
      video.load();
    }
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  }, []);

  const stop = useCallback(() => {
    operationRef.current++;
    stopMedia();
    fileRef.current = null;
    setSource(null);
    setFileName("");
    setFaceCount(0);
    setStarting(false);
  }, [stopMedia]);

  const loadProcessor = useCallback(() => {
    if (!loadingRef.current) {
      setStatus("loading");
      const pending = (async () => {
        const { createPrivacyProcessor } = await import("@/lib/vision/create-privacy-processor");
        const processor = createPrivacyProcessor();
        try {
          await processor.load();
          return processor;
        } catch (error) {
          await processor.dispose();
          throw error;
        }
      })();
      loadingRef.current = pending;
      void pending.then((processor) => {
        if (loadingRef.current !== pending) {
          void processor.dispose();
          return;
        }
        processorRef.current = processor;
        setStatus("ready");
      }, () => {
        if (loadingRef.current === pending) {
          loadingRef.current = null;
          setStatus("error");
        }
      });
    }
    return loadingRef.current;
  }, []);

  const start = useCallback(async (file?: File) => {
    stop();
    const operation = operationRef.current;
    setStarting(true);
    setError("");
    let acquiredStream: MediaStream | null = null;
    try {
      const processor = await loadProcessor();
      if (operation !== operationRef.current) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) throw new Error("Não foi possível preparar o vídeo.");
      if (file) {
        if (file.type && !file.type.startsWith("video/")) {
          throw new Error("Selecione um arquivo de vídeo.");
        }
        urlRef.current = URL.createObjectURL(file);
        video.src = urlRef.current;
        video.loop = true;
      } else {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Câmera indisponível. Acesse por localhost ou HTTPS.");
        }
        acquiredStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (operation !== operationRef.current) {
          acquiredStream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = acquiredStream;
        video.srcObject = acquiredStream;
        video.loop = false;
      }
      await video.play();
      if (operation !== operationRef.current) return;
      processor.setPixelationEnabled(pixelateRef.current);
      processor.start({
        source: video,
        output: canvas,
        onFacesDetected: (faces) => {
          if (operation === operationRef.current) setFaceCount(faces.length);
        },
        onError: (error) => {
          if (operation !== operationRef.current) return;
          stop();
          setError(error.message);
        },
      });
      fileRef.current = file ?? null;
      setFileName(file?.name ?? "");
      setSource(file ? "file" : "webcam");
    } catch (error) {
      // A cancelled operation must never stop a newer source.
      if (operation !== operationRef.current) return;
      stop();
      const message = error instanceof Error ? error.message : "Não foi possível iniciar o vídeo.";
      setError(error instanceof DOMException && error.name === "NotAllowedError"
        ? "Permita o acesso à câmera no navegador e tente novamente."
        : message);
    } finally {
      if (operation === operationRef.current) setStarting(false);
    }
  }, [loadProcessor, stop]);

  const clearModel = useCallback(() => {
    stop();
    const processor = processorRef.current;
    processorRef.current = null;
    loadingRef.current = null;
    if (processor) void processor.dispose();
    setStatus("idle");
    setError("");
  }, [stop]);

  useEffect(() => () => {
    operationRef.current++;
    stopMedia();
    const processor = processorRef.current;
    processorRef.current = null;
    loadingRef.current = null;
    if (processor) void processor.dispose();
  }, [stopMedia]);

  return {
    videoRef, canvasRef, status, starting, source, fileName, faceCount, error, pixelate,
    start, stop, clearModel,
    restart: () => start(fileRef.current ?? undefined),
    setPixelate: (enabled: boolean) => {
      pixelateRef.current = enabled;
      processorRef.current?.setPixelationEnabled(enabled);
      setPixelate(enabled);
    },
  };
}
