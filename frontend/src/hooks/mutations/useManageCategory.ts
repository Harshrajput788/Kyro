import { useMutation, useQueryClient } from "@tanstack/react-query";
import { categoryService } from "@/services/category.service";

export function useManageCategory() {
    const queryClient = useQueryClient();

    const createCategory = useMutation({
        mutationFn: categoryService.createCategory,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["categories"] });
        },
    });

    const updateCategory = useMutation({
        mutationFn: ({
            id,
            name,
        }: {
            id: number;
            name: string;
        }) => categoryService.updateCategory(id, name),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["categories"] });
        },
    });

    const deleteCategory = useMutation({
        mutationFn: categoryService.deleteCategory,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["categories"] });
        },
    });

    return {
        createCategory,
        updateCategory,
        deleteCategory,
    };
}