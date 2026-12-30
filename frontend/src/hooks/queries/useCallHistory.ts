import { useQuery } from "@tanstack/react-query";
import { getCallHistory } from "@/services/call.service";

export const useCallHistory = (page = 1, limit = 20) => {
    return useQuery({
        queryKey: ["call-history", page, limit],
        queryFn: ({ signal }) =>
            getCallHistory(page, limit, signal),
        staleTime: 30 * 1000,
    });
};