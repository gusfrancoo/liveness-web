"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getApiStatus } from "@/lib/http/api-error";
import { getLatestFaceOperation, sendFacePhoto } from "./services/face-enrollment-service";
import { getPollingInterval, isProcessing, maxFollowTime } from "./face-operation-polling";

export function useFaceProcessing(userId: string | undefined, enabled: boolean, onUnauthorized: () => void) {
  const client = useQueryClient();
  const queryKey = ["face-processing", userId];
  const operationQuery = useQuery({
    queryKey,
    queryFn: ({ signal }) => getLatestFaceOperation(signal),
    enabled,
    retry: false,
    refetchIntervalInBackground: false,
    refetchInterval: (query) => getPollingInterval(query.state.data, Date.now(), Math.random(), getApiStatus(query.state.error)),
  });

  const mutation = useMutation({
    mutationFn: sendFacePhoto,
    retry: false,
    gcTime: 0,
    onMutate: () => client.cancelQueries({ queryKey }),
    onSuccess: (operation) => client.setQueryData(queryKey, operation),
    onError: (error) => {
      if (getApiStatus(error) === 401) onUnauthorized();
      // Recupera a operacao se a resposta do POST se perder, sem reenviar a foto.
      void client.invalidateQueries({ queryKey });
    },
  });

  const operation = operationQuery.data;
  const processing = isProcessing(operation);
  const unknown = operation?.status === "UNKNOWN";
  const autoPaused = Boolean(processing && operation
    && operationQuery.dataUpdatedAt - Date.parse(operation.createdAt) >= maxFollowTime);

  return {
    mutation,
    operationQuery,
    operation,
    processing,
    unknown,
    autoPaused,
    canSend: enabled && operationQuery.isSuccess && !processing && !unknown && !mutation.isPending && !operationQuery.isFetching,
  };
}
