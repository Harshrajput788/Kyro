import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tagService } from "@/services/tag.service";

export function useManageTag() {
    const queryClient = useQueryClient();

    const createTag = useMutation({
        mutationFn: tagService.createTag,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["tags"] });
        },
    });

    const deleteTag = useMutation({
        mutationFn: tagService.deleteTag,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["tags"] });
        },
    });

    return {
        createTag,
        deleteTag,
    };
}