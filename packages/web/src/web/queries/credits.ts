import { useQuery } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useCredits() {
  return useQuery(orpc.credits.balance.queryOptions({ staleTime: 30 * 1000 }));
}
