import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const runtimeDirectory = path.dirname(require.resolve("onnxruntime-web"));
const outputDirectory = new URL("../public/onnx/", import.meta.url);
await mkdir(outputDirectory, { recursive: true });
for (const file of [
  "ort-wasm-simd-threaded.mjs", "ort-wasm-simd-threaded.wasm",
  "ort-wasm-simd-threaded.jsep.mjs", "ort-wasm-simd-threaded.jsep.wasm",
]) {
  await copyFile(path.join(runtimeDirectory, file), new URL(file, outputDirectory));
}
