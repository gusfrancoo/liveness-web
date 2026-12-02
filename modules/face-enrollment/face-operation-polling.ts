import type { FaceOperation } from "./services/face-operation-contract";

export const maxFollowTime = 15 * 60 * 1000;

export function isProcessing(operation?: FaceOperation | null): boolean {
  return operation?.status === "PENDING" || operation?.status === "PROCESSING";
}

export function getPollingInterval(
  operation: FaceOperation | null | undefined,
  now: number,
  random: number,
  errorStatus?: number,
): number | false {
  if (!operation || !isProcessing(operation) || errorStatus === 401 || errorStatus === 403) return false;

  const age = Math.max(0, now - Date.parse(operation.createdAt));
  if (age >= maxFollowTime) return false;

  const delay = age < 5_000 ? 5_000 : age < 20_000 ? 10_000 : 15_000;
  return Math.round(delay * (0.9 + random * 0.2));
}
