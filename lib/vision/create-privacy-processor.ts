import * as ort from "onnxruntime-web";
import { FacePrivacyProcessor } from "./face-privacy-processor";

// Keep the runtime assets local and from the installed package's exact build.
export function createPrivacyProcessor() {
  ort.env.wasm.wasmPaths = "/onnx/";
  ort.env.wasm.numThreads = 1;
  return new FacePrivacyProcessor();
}
