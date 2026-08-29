import { useQuery } from "@tanstack/react-query";
import { orpc } from "../lib/api";

export function useLibrary(input: {
  search?: string;
  subjectType?: string;
  style?: string;
  savedOnly?: boolean;
}) {
  return useQuery(orpc.library.list.queryOptions({ input }));
}
