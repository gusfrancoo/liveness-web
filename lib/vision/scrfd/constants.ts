export const SCRFD_MODEL_PATH =
  '/models/scrfd/scrfd_2.5g_bnkps_shape640x640.onnx'

export const SCRFD_INPUT_WIDTH = 640
export const SCRFD_INPUT_HEIGHT = 640

export const SCRFD_INPUT_MEAN = 127.5
export const SCRFD_INPUT_STD = 128

export const SCRFD_SCORE_THRESHOLD = 0.4
export const SCRFD_NMS_THRESHOLD = 0.4

export const SCRFD_EXECUTION_PROVIDERS = ['wasm'] as const
