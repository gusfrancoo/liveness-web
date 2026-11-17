import * as ort from 'onnxruntime-web'
import type { FaceDetectOptions, FaceDetection } from '../types'
import {
  SCRFD_EXECUTION_PROVIDERS,
  SCRFD_INPUT_HEIGHT,
  SCRFD_INPUT_MEAN,
  SCRFD_INPUT_STD,
  SCRFD_INPUT_WIDTH,
  SCRFD_MODEL_PATH,
  SCRFD_NMS_THRESHOLD,
  SCRFD_SCORE_THRESHOLD
} from './constants'

type ScrfdDetectorConfig = {
  modelPath?: string
  scoreThreshold?: number
  nmsThreshold?: number
}

type ScrfdInputSource = HTMLVideoElement | HTMLCanvasElement | HTMLImageElement

type ScrfdPreprocessResult = {
  tensor: ort.Tensor
  sourceWidth: number
  sourceHeight: number
  scale: number
  padX: number
  padY: number
}

function clampValue(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function intersectionOverUnion(first: FaceDetection, second: FaceDetection) {
  const firstX2 = first.box.x + first.box.width
  const firstY2 = first.box.y + first.box.height
  const secondX2 = second.box.x + second.box.width
  const secondY2 = second.box.y + second.box.height

  const intersectionWidth = Math.max(
    0,
    Math.min(firstX2, secondX2) - Math.max(first.box.x, second.box.x)
  )
  const intersectionHeight = Math.max(
    0,
    Math.min(firstY2, secondY2) - Math.max(first.box.y, second.box.y)
  )
  const intersectionArea = intersectionWidth * intersectionHeight
  const unionArea =
    first.box.width * first.box.height +
    second.box.width * second.box.height -
    intersectionArea

  return unionArea > 0 ? intersectionArea / unionArea : 0
}

function nonMaxSuppression(detections: FaceDetection[], threshold: number) {
  const sortedDetections = [...detections].sort(
    (first, second) => second.score - first.score
  )
  const selectedDetections: FaceDetection[] = []

  for (const detection of sortedDetections) {
    const overlapsSelectedDetection = selectedDetections.some(
      (selected) => intersectionOverUnion(detection, selected) > threshold
    )

    if (!overlapsSelectedDetection) {
      selectedDetections.push(detection)
    }
  }

  return selectedDetections
}

export class ScrfdDetector {
  private session: ort.InferenceSession | null = null
  private inputName = ''
  private outputNames: string[] = []
  private isDetecting = false
  private preprocessResources: {
    canvas: HTMLCanvasElement
    context: CanvasRenderingContext2D
    data: Float32Array
  } | null = null
  private readonly modelPath: string
  private readonly scoreThreshold: number
  private readonly nmsThreshold: number

  constructor(config: ScrfdDetectorConfig = {}) {
    this.modelPath = config.modelPath ?? SCRFD_MODEL_PATH
    this.scoreThreshold = config.scoreThreshold ?? SCRFD_SCORE_THRESHOLD
    this.nmsThreshold = config.nmsThreshold ?? SCRFD_NMS_THRESHOLD
  }

  async load() {
    if (this.session) return

    this.session = await ort.InferenceSession.create(this.modelPath, {
      executionProviders: [...SCRFD_EXECUTION_PROVIDERS]
    })

    this.inputName = this.session.inputNames[0] ?? ''
    this.outputNames = [...this.session.outputNames]

    if (!this.inputName || !this.outputNames.length) {
      this.dispose()
      throw new Error('Modelo SCRFD carregado sem entradas ou saidas validas.')
    }
  }

  async detect(
    source: ScrfdInputSource,
    options: FaceDetectOptions = {}
  ): Promise<FaceDetection[]> {
    if (!this.session) {
      throw new Error('Modelo SCRFD ainda nao foi carregado.')
    }

    // The input buffer is shared between frames; never overwrite it during a run.
    if (this.isDetecting) {
      throw new Error('Ja existe uma deteccao em andamento.')
    }

    this.isDetecting = true

    try {
      const input = this.preprocess(source)
      const outputs = await this.session.run({
        [this.inputName]: input.tensor
      })

      return this.postprocess(
        outputs,
        input,
        options.scoreThreshold ?? this.scoreThreshold,
        options.nmsThreshold ?? this.nmsThreshold
      )
    } finally {
      this.isDetecting = false
    }
  }

  private preprocess(source: ScrfdInputSource): ScrfdPreprocessResult {
    const { width: sourceWidth, height: sourceHeight } =
      this.getSourceSize(source)

    if (sourceWidth <= 0 || sourceHeight <= 0) {
      throw new Error('A fonte de video ainda nao possui dimensoes validas.')
    }

    const scale = Math.min(
      SCRFD_INPUT_WIDTH / sourceWidth,
      SCRFD_INPUT_HEIGHT / sourceHeight
    )

    const resizedWidth = Math.round(sourceWidth * scale)
    const resizedHeight = Math.round(sourceHeight * scale)
    const padX = Math.floor((SCRFD_INPUT_WIDTH - resizedWidth) / 2)
    const padY = Math.floor((SCRFD_INPUT_HEIGHT - resizedHeight) / 2)

    if (!this.preprocessResources) {
      const canvas = document.createElement('canvas')
      canvas.width = SCRFD_INPUT_WIDTH
      canvas.height = SCRFD_INPUT_HEIGHT

      const context = canvas.getContext('2d')
      if (!context) throw new Error('Nao foi possivel criar canvas.')

      this.preprocessResources = {
        canvas,
        context,
        data: new Float32Array(3 * SCRFD_INPUT_WIDTH * SCRFD_INPUT_HEIGHT)
      }
    }

    const { canvas, context, data } = this.preprocessResources

    context.fillStyle = 'rgb(0, 0, 0)'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(source, padX, padY, resizedWidth, resizedHeight)

    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
    const channelSize = SCRFD_INPUT_WIDTH * SCRFD_INPUT_HEIGHT

    for (let i = 0; i < channelSize; i++) {
      const pixelIndex = i * 4

      data[i] = (pixels[pixelIndex] - SCRFD_INPUT_MEAN) / SCRFD_INPUT_STD
      data[channelSize + i] =
        (pixels[pixelIndex + 1] - SCRFD_INPUT_MEAN) / SCRFD_INPUT_STD
      data[channelSize * 2 + i] =
        (pixels[pixelIndex + 2] - SCRFD_INPUT_MEAN) / SCRFD_INPUT_STD
    }

    return {
      tensor: new ort.Tensor('float32', data, [
        1,
        3,
        SCRFD_INPUT_HEIGHT,
        SCRFD_INPUT_WIDTH
      ]),
      sourceWidth,
      sourceHeight,
      scale,
      padX,
      padY
    }
  }

  private postprocess(
    outputs: Record<string, ort.Tensor>,
    input: ScrfdPreprocessResult,
    scoreThreshold: number,
    nmsThreshold: number
  ): FaceDetection[] {
    const detections: FaceDetection[] = []

    for (const stride of [8, 16, 32]) {
      const scores = outputs[`score_${stride}`]?.data as Float32Array
      const boxes = outputs[`bbox_${stride}`]?.data as Float32Array

      if (!scores || !boxes) continue

      const featureWidth = SCRFD_INPUT_WIDTH / stride
      const featureHeight = SCRFD_INPUT_HEIGHT / stride
      const anchorCount = scores.length / (featureWidth * featureHeight)

      for (let i = 0; i < scores.length; i++) {
        const score = scores[i]

        if (score < scoreThreshold) continue

        const anchorIndex = Math.floor(i / anchorCount)
        const gridX = anchorIndex % featureWidth
        const gridY = Math.floor(anchorIndex / featureWidth)
        const centerX = gridX * stride
        const centerY = gridY * stride
        const boxIndex = i * 4
        const left = boxes[boxIndex] * stride
        const top = boxes[boxIndex + 1] * stride
        const right = boxes[boxIndex + 2] * stride
        const bottom = boxes[boxIndex + 3] * stride
        const x1 = clampValue(
          (centerX - left - input.padX) / input.scale,
          0,
          input.sourceWidth
        )
        const y1 = clampValue(
          (centerY - top - input.padY) / input.scale,
          0,
          input.sourceHeight
        )
        const x2 = clampValue(
          (centerX + right - input.padX) / input.scale,
          0,
          input.sourceWidth
        )
        const y2 = clampValue(
          (centerY + bottom - input.padY) / input.scale,
          0,
          input.sourceHeight
        )

        if (x2 <= x1 || y2 <= y1) continue

        detections.push({
          score,
          box: {
            x: x1,
            y: y1,
            width: x2 - x1,
            height: y2 - y1
          }
        })
      }
    }

    return nonMaxSuppression(detections, nmsThreshold)
  }

  private getSourceSize(source: ScrfdInputSource) {
    if ('videoWidth' in source) {
      return {
        width: source.videoWidth,
        height: source.videoHeight
      }
    }

    if ('naturalWidth' in source) {
      return {
        width: source.naturalWidth,
        height: source.naturalHeight
      }
    }

    return {
      width: source.width,
      height: source.height
    }
  }

  isLoaded() {
    return Boolean(this.session)
  }

  getModelInfo() {
    return {
      inputName: this.inputName,
      outputNames: this.outputNames,
      modelPath: this.modelPath
    }
  }

  dispose() {
    this.session?.release()
    this.session = null
    this.preprocessResources = null
    this.inputName = ''
    this.outputNames = []
  }
}
