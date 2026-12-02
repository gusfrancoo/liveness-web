import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

// Usa o compilador ja instalado no projeto, sem adicionar um framework de testes.
const source = readFileSync(new URL("./face-operation-polling.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
const exports = {};
runInNewContext(compiled.outputText, { exports });
const { getPollingInterval, maxFollowTime } = exports;
const createdAt = "2026-12-02T12:00:00Z";
const start = Date.parse(createdAt);
const operation = { status: "PENDING", createdAt };

test("aumenta o intervalo e limita a espera entre consultas", () => {
  assert.equal(getPollingInterval(operation, start, 0.5), 5_000);
  assert.equal(getPollingInterval(operation, start + 5_000, 0.5), 10_000);
  assert.equal(getPollingInterval(operation, start + 20_000, 0.5), 15_000);
  assert.equal(getPollingInterval(operation, start + 60_000, 0), 13_500);
  assert.equal(getPollingInterval(operation, start + 60_000, 1), 16_500);
});

test("para nos estados finais e quando nao existe operacao", () => {
  for (const status of ["COMPLETED", "FAILED", "UNKNOWN"]) {
    assert.equal(getPollingInterval({ ...operation, status }, start, 0.5), false);
  }
  assert.equal(getPollingInterval(null, start, 0.5), false);
});

test("pausa apos o limite de acompanhamento ou quando perde autorizacao", () => {
  assert.equal(getPollingInterval(operation, start + maxFollowTime, 0.5), false);
  assert.equal(getPollingInterval(operation, start, 0.5, 401), false);
  assert.equal(getPollingInterval(operation, start, 0.5, 403), false);
});

test("falha de consulta nao transforma o cadastro em falha nem encerra o acompanhamento", () => {
  assert.equal(getPollingInterval(operation, start + 30_000, 0.5, 503), 15_000);
  assert.equal(getPollingInterval(operation, start + 30_000, 0.5), 15_000);
  assert.equal(operation.status, "PENDING");
});
