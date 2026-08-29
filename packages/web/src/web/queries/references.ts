import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useReferences(input: { category?: string; mineOnly?: boolean }) {
  return useQuery(orpc.references.list.queryOptions({ input }));
}

export function useReferenceCategories() {
  return useQuery(orpc.references.categories.queryOptions({ staleTime: Infinity }));
}

export function useUploadReference() {
  const qc = useQueryClient();
  return useMutation(
    orpc.references.uploadUserReference.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.references.key() }),
    }),
  );
}

export function useImportPinterest() {
  const qc = useQueryClient();
  return useMutation(
    orpc.references.importPinterestUrl.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.references.key() }),
    }),
  );
}
