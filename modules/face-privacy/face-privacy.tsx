"use client";

import { Button, Label, Switch } from "@heroui/react";
import { Camera, FolderOpen, RotateCcw, ScanFace, Square, Trash2 } from "lucide-react";
import { useRef } from "react";
import { ContentCard } from "@/components/shared/content-card";
import { PageHeader } from "@/components/shared/page-header";
import { useFacePrivacy } from "./use-face-privacy";

const modelLabels = { idle: "Aguardando", loading: "Carregando…", ready: "Carregado", error: "Erro" };

export default function FacePrivacy() {
  const { videoRef, canvasRef, status, starting, source, fileName, faceCount, error, pixelate, start, stop, clearModel, restart, setPixelate } = useFacePrivacy();
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <PageHeader
        title="Face Privacy"
        description="Teste a pixelização de rostos com sua webcam ou um vídeo local. O processamento acontece no navegador."
      />
      <ContentCard title="Vídeo e detecção">
        <div className="mb-5 grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-center">
          <Button isDisabled={starting} onPress={() => void start()}><Camera size={16} />Iniciar webcam</Button>
          <Button variant="secondary" isDisabled={starting} onPress={() => inputRef.current?.click()}><FolderOpen size={16} />Selecionar vídeo</Button>
          <Button variant="secondary" isDisabled={!source && !starting} onPress={stop}><Square size={16} />Parar</Button>
          <Button variant="secondary" isDisabled={!source || starting} onPress={() => void restart()}><RotateCcw size={16} />Reiniciar</Button>
          <Button variant="tertiary" onPress={clearModel}><Trash2 size={16} />Liberar modelo</Button>
          <input ref={inputRef} type="file" accept="video/*" aria-label="Selecionar vídeo local" className="hidden" onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void start(file);
          }} />
        </div>
        <div className="relative aspect-video overflow-hidden rounded-lg bg-slate-950">
          <video ref={videoRef} muted playsInline aria-hidden="true" className="pointer-events-none absolute h-px w-px opacity-0" />
          <canvas ref={canvasRef} role="img" aria-label="Vídeo processado" className="absolute inset-0 h-full w-full object-contain" />
          {!source && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-sm text-slate-400">
            <ScanFace size={36} aria-hidden="true" />
            <p role="status">{starting ? "Preparando modelo e vídeo…" : "Inicie a webcam ou selecione um vídeo para testar."}</p>
          </div>}
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <Switch isSelected={pixelate} onChange={setPixelate}>
            <Switch.Content>
              <Switch.Control><Switch.Thumb /></Switch.Control>
              <Label>Pixelizar rostos</Label>
            </Switch.Content>
          </Switch>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600" role="status">
            <span>Modelo: {modelLabels[status]}</span>
            <span>Fonte: {source === "webcam" ? "Webcam" : source === "file" ? "Vídeo local" : "Nenhuma"}</span>
            <span>Rostos detectados: {faceCount}</span>
          </div>
        </div>
        {fileName && <p className="mt-4 break-all text-sm text-slate-500">Arquivo: {fileName}</p>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <p className="mt-5 text-xs leading-5 text-slate-400">Modelo SCRFD · Vídeos e frames permanecem neste navegador. Rostos não detectados podem aparecer sem pixelização.</p>
      </ContentCard>
    </div>
  );
}
