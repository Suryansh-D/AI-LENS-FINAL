import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useProjects() {
  return useQuery(orpc.projects.list.queryOptions());
}

export function useProject(id: string) {
  return useQuery(orpc.projects.get.queryOptions({ input: { id }, enabled: Boolean(id) }));
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation(
    orpc.projects.create.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.projects.key() }),
    }),
  );
}

export function useRenameProject() {
  const qc = useQueryClient();
  return useMutation(
    orpc.projects.rename.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.projects.key() }),
    }),
  );
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation(
    orpc.projects.remove.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.projects.key() }),
    }),
  );
}
