import { getFaceOperation } from "@/modules/face-enrollment/services/face-enrollment-server";

export async function GET(request: Request, { params }: { params: Promise<{ operationId: string }> }) {
  const { operationId } = await params;
  return getFaceOperation(request, operationId);
}
