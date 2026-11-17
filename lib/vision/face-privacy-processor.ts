import { ScrfdDetector } from './scrfd'
import type { FaceDetection } from './types'

export type FacePrivacyProcessorConfig = {
  modelPath?: string
  scoreThreshold?: number
  nmsThreshold?: number
  pixelSize?: number
  paddingRatio?: number
  pixelateFaces?: boolean
}

export type FacePrivacyProcessorStartOptions = {
  source: HTMLVideoElement
  output: HTMLCanvasElement
  onFacesDetected?: (faces: FaceDetection[]) => void
  onError?: (error: Error) => void
}

const DEFAULT_PIXEL_SIZE = 6
const DEFAULT_PADDING_RATIO = 0.15

function normalizeError(error: unknown) {
  return error instanceof Error
    ? error
    : new Error('Nao foi possivel detectar faces no frame.')
}

export class FacePrivacyProcessor {
  private readonly detector: ScrfdDetector
  private readonly pixelSize: number
  private readonly paddingRatio: number
  private analysisCanvas: HTMLCanvasElement | null = null
  private analysisContext: CanvasRenderingContext2D | null = null
  private pixelationContext: CanvasRenderingContext2D | null = null
  private source: HTMLVideoElement | null = null
  private output: HTMLCanvasElement | null = null
  private outputContext: CanvasRenderingContext2D | null = null
  private animationFrameId: number | null = null
  private detectionBusy = false
  private frameTask: Promise<void> | null = null
  private running = false
  private runId = 0
  private lastVideoTime = -1
  private pixelateFaces: boolean
  private onFacesDetected?: (faces: FaceDetection[]) => void
  private onError?: (error: Error) => void

  constructor(config: FacePrivacyProcessorConfig = {}) {
    this.detector = new ScrfdDetector({
      modelPath: config.modelPath,
      scoreThreshold: config.scoreThreshold,
      nmsThreshold: config.nmsThreshold
    })
    this.pixelSize = config.pixelSize ?? DEFAULT_PIXEL_SIZE
    this.paddingRatio = config.paddingRatio ?? DEFAULT_PADDING_RATIO
    this.pixelateFaces = config.pixelateFaces ?? true
  }

  async load() {
    await this.detector.load()
    return this.detector.getModelInfo()
  }

  setPixelationEnabled(enabled: boolean) {
    this.pixelateFaces = enabled
  }

  start({
    source,
    output,
    onFacesDetected,
    onError
  }: FacePrivacyProcessorStartOptions) {
    if (this.running) return

    const outputContext = output.getContext('2d')

    if (!outputContext) {
      throw new Error('Nao foi possivel criar o canvas de saida.')
    }

    this.source = source
    this.output = output
    this.outputContext = outputContext
    this.onFacesDetected = onFacesDetected
    this.onError = onError
    this.lastVideoTime = -1
    this.running = true

    const runId = ++this.runId
    this.scheduleNextFrame(runId)
  }

  stop() {
    this.running = false
    this.runId += 1

    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId)
      this.animationFrameId = null
    }

    this.clearOutput()
    this.source = null
    this.output = null
    this.outputContext = null
    this.onFacesDetected = undefined
    this.onError = undefined
    this.lastVideoTime = -1
  }

  async dispose() {
    this.stop()
    // Let a cancelled inference settle before releasing its session and buffers.
    await this.frameTask
    this.detector.dispose()
    this.analysisCanvas = null
    this.analysisContext = null
    this.pixelationContext = null
  }

  private scheduleNextFrame(runId: number) {
    this.animationFrameId = requestAnimationFrame(() => {
      this.frameTask = this.processNextFrame(runId)
    })
  }

  private async processNextFrame(runId: number) {
    if (!this.running || this.runId !== runId || !this.source) return

    const source = this.source

    if (
      !this.detectionBusy &&
      source.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
      !source.seeking &&
      source.currentTime !== this.lastVideoTime
    ) {
      this.detectionBusy = true

      try {
        this.lastVideoTime = source.currentTime
        const analysisCanvas = this.captureFrame(source)
        const faces = await this.detector.detect(analysisCanvas)

        if (!this.running || this.runId !== runId || this.source !== source)
          return

        this.drawProcessedFrame(analysisCanvas, faces)
        this.onFacesDetected?.(faces)
      } catch (error) {
        if (this.runId !== runId) return

        const onError = this.onError
        this.stop()
        onError?.(normalizeError(error))
        return
      } finally {
        this.detectionBusy = false
      }
    }

    if (this.running && this.runId === runId) {
      this.scheduleNextFrame(runId)
    }
  }

  private captureFrame(source: HTMLVideoElement) {
    if (!this.analysisCanvas || !this.analysisContext) {
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')

      if (!context) {
        throw new Error('Nao foi possivel capturar o frame do video.')
      }

      this.analysisCanvas = canvas
      this.analysisContext = context
    }

    const canvas = this.analysisCanvas

    if (
      canvas.width !== source.videoWidth ||
      canvas.height !== source.videoHeight
    ) {
      canvas.width = source.videoWidth
      canvas.height = source.videoHeight
    }

    this.analysisContext.drawImage(source, 0, 0, canvas.width, canvas.height)

    return canvas
  }

  private getPixelationContext() {
    if (!this.pixelationContext) {
      const canvas = document.createElement('canvas')
      canvas.width = this.pixelSize
      canvas.height = this.pixelSize
      this.pixelationContext = canvas.getContext('2d')
    }

    if (!this.pixelationContext) {
      throw new Error('Nao foi possivel criar o canvas de pixelizacao.')
    }

    return this.pixelationContext
  }

  private drawProcessedFrame(
    sourceFrame: HTMLCanvasElement,
    faces: FaceDetection[]
  ) {
    if (!this.output || !this.outputContext) return

    if (
      this.output.width !== sourceFrame.width ||
      this.output.height !== sourceFrame.height
    ) {
      this.output.width = sourceFrame.width
      this.output.height = sourceFrame.height
    }

    const context = this.outputContext
    context.drawImage(sourceFrame, 0, 0)

    if (!this.pixelateFaces) return

    const pixelationContext = this.getPixelationContext()
    const smallCanvas = pixelationContext.canvas

    context.save()
    context.imageSmoothingEnabled = false

    for (const face of faces) {
      const { x, y, width, height } = face.box
      const paddingX = width * this.paddingRatio
      const paddingY = height * this.paddingRatio
      const left = Math.max(0, Math.floor(x - paddingX))
      const top = Math.max(0, Math.floor(y - paddingY))
      const right = Math.min(sourceFrame.width, Math.ceil(x + width + paddingX))
      const bottom = Math.min(
        sourceFrame.height,
        Math.ceil(y + height + paddingY)
      )
      const cropWidth = right - left
      const cropHeight = bottom - top

      if (cropWidth <= 0 || cropHeight <= 0) continue

      pixelationContext.drawImage(
        sourceFrame,
        left,
        top,
        cropWidth,
        cropHeight,
        0,
        0,
        smallCanvas.width,
        smallCanvas.height
      )

      context.drawImage(smallCanvas, left, top, cropWidth, cropHeight)
    }

    context.restore()
  }

  private clearOutput() {
    if (!this.output || !this.outputContext) return

    this.outputContext.clearRect(0, 0, this.output.width, this.output.height)
  }
}
