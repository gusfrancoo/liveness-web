export type Point = {
  x: number
  y: number
}

export type FaceBox = {
  x: number
  y: number
  width: number
  height: number
}

export type FaceDetection = {
  box: FaceBox
  score: number
  landmarks?: Point[]
}

export type FaceDetectOptions = {
  scoreThreshold?: number
  nmsThreshold?: number
}
