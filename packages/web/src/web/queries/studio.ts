import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { client, orpc } from "../lib/api";

/** Uploads a file to storage via presigned URL and registers it as an asset. */
export function useUploadImage() {
  return useMutation({
    mutationFn: async (params: {
      file: File;
      projectId?: string | null;
      type: "original" | "reference";
    }) => {
      const { file, projectId, type } = params;
      const { url, key } = await client.uploads.presign({
        filename: file.name,
        contentType: file.type,
        size: file.size,
      });
      const put = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!put.ok) throw new Error("Upload failed. Please retry.");
      return client.uploads.register({
        key,
        projectId: projectId ?? null,
        type,
        contentType: file.type,
        size: file.size,
      });
    },
  });
}

export function useAnalyze() {
  return useMutation(orpc.ai.analyze.mutationOptions());
}

export function useEnhance() {
  return useMutation(orpc.ai.enhance.mutationOptions());
}

export function useGenerate() {
  const qc = useQueryClient();
  return useMutation(
    orpc.ai.generate.mutationOptions({
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: orpc.projects.key() });
        qc.invalidateQueries({ queryKey: orpc.library.key() });
        qc.invalidateQueries({ queryKey: orpc.credits.key() });
      },
    }),
  );
}

export function useRedo() {
  const qc = useQueryClient();
  return useMutation(
    orpc.ai.redo.mutationOptions({
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: orpc.projects.key() });
        qc.invalidateQueries({ queryKey: orpc.library.key() });
        qc.invalidateQueries({ queryKey: orpc.credits.key() });
      },
    }),
  );
}

export function useSaveGeneration() {
  const qc = useQueryClient();
  return useMutation(
    orpc.ai.save.mutationOptions({
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: orpc.library.key() });
        qc.invalidateQueries({ queryKey: orpc.projects.key() });
      },
    }),
  );
}

export function usePresets() {
  return useQuery(orpc.presets.list.queryOptions({ staleTime: 5 * 60 * 1000 }));
}

/** Invalidates everything a finished shoot can change. */
export function useRefreshShootData() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: orpc.projects.key() });
    qc.invalidateQueries({ queryKey: orpc.library.key() });
    qc.invalidateQueries({ queryKey: orpc.credits.key() });
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Polls batchStatus until the shoot completes or fails. Transient network or
 * proxy errors are tolerated; only 20 consecutive misses give up.
 */
export async function waitForBatch(batchId: string) {
  const started = Date.now();
  let misses = 0;
  while (Date.now() - started < 8 * 60 * 1000) {
    await sleep(3000);
    let res: Awaited<ReturnType<typeof client.ai.batchStatus>>;
    try {
      res = await client.ai.batchStatus({ batchId });
      misses = 0;
    } catch {
      misses += 1;
      if (misses >= 20) {
        throw new Error(
          "Connection hiccup. Your shoot may still finish, check the session history in a minute.",
        );
      }
      continue;
    }
    if (res.status === "completed") return res.generations;
    if (res.status === "failed") {
      throw new Error(res.message ?? "Generation failed. Please retry.");
    }
  }
  throw new Error(
    "This shoot is taking longer than expected. Check the session history in a minute.",
  );
}

const GARBAGE_ERROR =
  /malformed|unexpected token|<html|failed to fetch|networkerror|load failed/i;

/** Maps any low-level transport garbage to friendly copy. */
export function shootErrorMessage(e: unknown): string {
  const message = e instanceof Error ? e.message : "";
  if (!message || message.length > 240 || GARBAGE_ERROR.test(message)) {
    return "Connection hiccup. Your shoot may still finish, check the session history in a minute.";
  }
  return message;
}
