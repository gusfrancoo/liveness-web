import { useEffect, useRef, useState } from "react";

export function usePhotoCapture() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef(0);
  const [isStarting, setIsStarting] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function stopCamera() {
    requestRef.current += 1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsReady(false);
    setIsStarting(false);
  }

  useEffect(() => () => {
    requestRef.current += 1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  async function startCamera() {
    stopCamera();
    const request = requestRef.current;
    setError(null);
    setPhoto(null);
    setPreviewUrl(null);
    setIsStarting(true);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Câmera indisponível. Use localhost ou HTTPS em um navegador compatível.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (request !== requestRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }
      video.srcObject = stream;
      await video.play();
      if (request === requestRef.current) setIsStarting(false);
    } catch (cause: unknown) {
      if (request !== requestRef.current) return;
      stopCamera();
      setError(cause instanceof DOMException && cause.name === "NotAllowedError"
        ? "Permissão de câmera negada. Autorize o acesso no navegador e tente novamente."
        : cause instanceof DOMException && cause.name === "NotFoundError"
          ? "Nenhuma câmera foi encontrada. Conecte uma câmera e tente novamente."
          : cause instanceof Error && !(cause instanceof DOMException)
            ? cause.message
            : "Não foi possível abrir a câmera. Verifique se ela está sendo usada por outro aplicativo.");
    }
  }

  async function capturePhoto() {
    const video = videoRef.current;
    if (!video || !isReady || !video.videoWidth || !video.videoHeight) return;
    const request = requestRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Não foi possível capturar a foto. Tente novamente.");
      return;
    }
    context.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (request !== requestRef.current) return;
    if (!blob) {
      setError("Não foi possível capturar a foto. Tente novamente.");
      return;
    }
    stopCamera();
    setError(null);
    setPhoto(blob);
    setPreviewUrl(URL.createObjectURL(blob));
  }

  return { videoRef, photo, previewUrl, error, isStarting, isReady, startCamera, stopCamera, capturePhoto,
    markReady: () => setIsReady(true) };
}
