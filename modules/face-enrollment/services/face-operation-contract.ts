export type FaceOperationStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED" | "UNKNOWN";

export type FaceOperation = {
  operationId: string;
  status: FaceOperationStatus;
  identifier: string | null;
  errorCode: string | null;
  createdAt: string;
  updatedAt: string;
  startedAt: string | null;
  finishedAt: string | null;
};

export function isFaceOperation(value: unknown): value is FaceOperation {
  if (typeof value !== "object" || value === null) return false;
  const operation = value as Record<string, unknown>;
  return typeof operation.operationId === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(operation.operationId)
    && typeof operation.status === "string"
    && ["PENDING", "PROCESSING", "COMPLETED", "FAILED", "UNKNOWN"].includes(operation.status)
    && typeof operation.createdAt === "string" && Number.isFinite(Date.parse(operation.createdAt))
    && typeof operation.updatedAt === "string" && Number.isFinite(Date.parse(operation.updatedAt))
    && (operation.identifier === null || typeof operation.identifier === "string")
    && (operation.errorCode === null || typeof operation.errorCode === "string")
    && (operation.startedAt === null || typeof operation.startedAt === "string")
    && (operation.finishedAt === null || typeof operation.finishedAt === "string")
    && (operation.status !== "COMPLETED" || (typeof operation.identifier === "string" && operation.identifier.trim().length > 0));
}
