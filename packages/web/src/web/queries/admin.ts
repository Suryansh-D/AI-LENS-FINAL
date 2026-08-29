import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useAdminMe() {
  return useQuery(orpc.admin.me.queryOptions({ staleTime: 5 * 60 * 1000, retry: false }));
}

export function useAdminOverview(enabled: boolean) {
  return useQuery(orpc.admin.overview.queryOptions({ enabled, retry: false }));
}

export function useAdminUsers(search: string, enabled: boolean) {
  return useQuery(
    orpc.admin.users.queryOptions({
      input: { search: search || undefined },
      enabled,
      retry: false,
    }),
  );
}

export function useGrantCredits() {
  const qc = useQueryClient();
  return useMutation(
    orpc.admin.grantCredits.mutationOptions({
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: orpc.admin.users.key() });
        qc.invalidateQueries({ queryKey: orpc.admin.overview.key() });
        qc.invalidateQueries({ queryKey: orpc.credits.key() });
      },
    }),
  );
}

export function useSetAdmin() {
  const qc = useQueryClient();
  return useMutation(
    orpc.admin.setAdmin.mutationOptions({
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: orpc.admin.users.key() });
        qc.invalidateQueries({ queryKey: orpc.admin.overview.key() });
      },
    }),
  );
}
