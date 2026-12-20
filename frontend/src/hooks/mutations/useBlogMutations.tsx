import { useMutation, useQueryClient } from "@tanstack/react-query";

import { blogService } from "@/services/blog.service";
import { blogKeys } from "@/hooks/queries/useBlogs";

import type { CreateBlogFormValues, UpdateBlogFormValues } from "@/schemas/blog.schemas";

export const useBlogMutations = () => {
    const queryClient = useQueryClient();

    const invalidateBlogs = async () => {
        await Promise.all([
            queryClient.invalidateQueries({
                queryKey: ["my-blogs"],
            }),
            queryClient.invalidateQueries({
                queryKey: ["blog-details"],
            }),
            queryClient.invalidateQueries({
                queryKey: blogKeys.all,
            }),
        ]);
    };

    const createBlog = useMutation({
        mutationFn: (payload: CreateBlogFormValues) =>
            blogService.createBlog(payload),

        onSuccess: invalidateBlogs
    });

    const updateBlog = useMutation({
        mutationFn: ({
            id,
            payload
        }: {
            id: number;
            payload: UpdateBlogFormValues;
        }) => blogService.updateBlog(id, payload),

        onSuccess: invalidateBlogs
    });

    const uploadThumbnail = useMutation({
        mutationFn: ({
            id,
            file
        }: {
            id: number;
            file: File;
        }) => blogService.uploadThumbnail(id, file),

        onSuccess: invalidateBlogs
    });

    const publishBlog = useMutation({
        mutationFn: (id: number) =>
            blogService.publishBlog(id),

        onSuccess: invalidateBlogs
    });

    const unpublishBlog = useMutation({
        mutationFn: (id: number) =>
            blogService.unpublishBlog(id),

        onSuccess: invalidateBlogs
    });

    const deleteBlog = useMutation({
        mutationFn: (id: number) =>
            blogService.deleteBlog(id),

        onSuccess: invalidateBlogs,
    });

    return {
        createBlog,
        updateBlog,
        uploadThumbnail,
        publishBlog,
        unpublishBlog,
        deleteBlog,
    };
};