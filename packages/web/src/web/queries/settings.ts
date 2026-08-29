import { useMutation, useQuery } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useStorageUsage() {
  return useQuery(orpc.settings.storageUsage.queryOptions());
}

export function useDeleteAccount() {
  return useMutation(orpc.settings.deleteAccount.mutationOptions());
}
