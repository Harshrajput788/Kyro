import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";

import {
  createBlogSchema,
  type CreateBlogFormValues,
} from "@/schemas/blog.schemas";

import { useBlogMutations } from "@/hooks/mutations/useBlogMutations";
import { useCategories } from "@/hooks/queries/useCategories";
import { useTags } from "@/hooks/queries/useTags";

import BlogEditor from "@/components/blog/BlogEditor";

export default function CreateBlogPage() {
  const navigate = useNavigate();

  const { createBlog, uploadThumbnail } = useBlogMutations();

  const {
    data: categories = [],
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
  } = useCategories();

  const {
    data: tags = [],
    isLoading: isTagsLoading,
    isError: isTagsError,
  } = useTags();

  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(
    null
  );
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<
    z.input<typeof createBlogSchema>,
    unknown,
    CreateBlogFormValues
  >({
    resolver: zodResolver(createBlogSchema),
    defaultValues: {
      title: "",
      description: "",
      content: "",
      categoryId: 0,
      tagIds: [],
      visibility: "PUBLIC",
    },
  });

  const selectedTags = useWatch({
    control,
    name: "tagIds",
    defaultValue: [],
  });

  const content = useWatch({
    control,
    name: "content",
  });

  const handleThumbnailChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setSubmitError("Only JPG, PNG and WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setSubmitError("Thumbnail must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setSubmitError(null);
    setThumbnail(file);
    setThumbnailPreview(URL.createObjectURL(file));
  };

  const onSubmit = async (values: CreateBlogFormValues) => {
    try {
      setSubmitError(null);

      const createdBlog = await createBlog.mutateAsync(values);

      if (thumbnail) {
        await uploadThumbnail.mutateAsync({
          id: Number(createdBlog?.id),
          file: thumbnail,
        });
      }

      navigate("/dashboard");
    } catch (error) {
      console.error("Failed to create blog:", error);
      setSubmitError(
        "Something went wrong. Your draft may have been created. Check your dashboard before trying again."
      );
    }
  };

  const isSubmitting = createBlog.isPending || uploadThumbnail.isPending;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          Create a Blog
        </h1>
        <p className="mt-2 text-muted-foreground">
          Share your thoughts and ideas with the Kyro community.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {/* Title */}
        <div className="space-y-2">
          <label htmlFor="title" className="text-sm font-medium">
            Blog Title
          </label>

          <input
            id="title"
            type="text"
            placeholder="Enter your blog title"
            {...register("title")}
            className="w-full rounded-lg border bg-background px-4 py-3 outline-none focus:border-primary"
          />

          {errors.title && (
            <p className="text-sm text-destructive">
              {errors.title.message}
            </p>
          )}
        </div>

        {/* Description */}
        <div className="space-y-2">
          <label htmlFor="description" className="text-sm font-medium">
            Description
          </label>

          <textarea
            id="description"
            rows={3}
            placeholder="Write a short description..."
            {...register("description")}
            className="w-full resize-y rounded-lg border bg-background px-4 py-3 outline-none focus:border-primary"
          />

          {errors.description && (
            <p className="text-sm text-destructive">
              {errors.description.message}
            </p>
          )}
        </div>

        {/* Category */}
        <div className="space-y-2">
          <label htmlFor="categoryId" className="text-sm font-medium">
            Category
          </label>

          <select
            id="categoryId"
            {...register("categoryId", { valueAsNumber: true })}
            disabled={isCategoriesLoading || isCategoriesError}
            className="w-full rounded-lg border bg-background px-4 py-3 outline-none focus:border-primary"
          >
            <option value={0} disabled>
              {isCategoriesLoading
                ? "Loading categories..."
                : "Select a category"}
            </option>

            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          {isCategoriesError && (
            <p className="text-sm text-destructive">
              Failed to load categories.
            </p>
          )}

          {errors.categoryId && (
            <p className="text-sm text-destructive">
              {errors.categoryId.message}
            </p>
          )}
        </div>

        {/* Tags */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Tags</label>

            <span className="text-xs text-muted-foreground">
              {selectedTags?.length}/5 selected
            </span>
          </div>

          {isTagsLoading && (
            <p className="text-sm text-muted-foreground">
              Loading tags...
            </p>
          )}

          {isTagsError && (
            <p className="text-sm text-destructive">
              Failed to load tags.
            </p>
          )}

          {!isTagsLoading && !isTagsError && tags.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No tags available.
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => {
              const isSelected = selectedTags?.includes(tag.id);
              const limitReached = Number(selectedTags?.length) >= 5;

              return (
                <label
                  key={tag.id}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                    isSelected
                      ? "border-primary bg-primary/10"
                      : "hover:bg-muted"
                  } ${
                    !isSelected && limitReached
                      ? "cursor-not-allowed opacity-50"
                      : "cursor-pointer"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    disabled={!isSelected && limitReached}
                    onChange={(event) => {
                      const updatedTags = event.target.checked
                        ? [...(selectedTags ?? []), tag.id]
                        : selectedTags?.filter((id) => id !== tag.id);

                      setValue("tagIds", updatedTags, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                    }}
                    className="accent-primary"
                  />

                  {tag.name}
                </label>
              );
            })}
          </div>

          {errors.tagIds && (
            <p className="text-sm text-destructive">
              {errors.tagIds.message}
            </p>
          )}
        </div>

        {/* Visibility */}
        <div className="space-y-2">
          <label htmlFor="visibility" className="text-sm font-medium">
            Visibility
          </label>

          <select
            id="visibility"
            {...register("visibility")}
            className="w-full rounded-lg border bg-background px-4 py-3 outline-none focus:border-primary"
          >
            <option value="PUBLIC">Public</option>
            <option value="PRIVATE">Private</option>
          </select>

          {errors.visibility && (
            <p className="text-sm text-destructive">
              {errors.visibility.message}
            </p>
          )}
        </div>

        {/* Thumbnail */}
        <div className="space-y-3">
          <label htmlFor="thumbnail" className="text-sm font-medium">
            Blog Thumbnail
          </label>

          <input
            id="thumbnail"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleThumbnailChange}
            className="block w-full text-sm file:mr-4 file:rounded-md file:border-0 file:bg-primary file:px-4 file:py-2 file:text-primary-foreground"
          />

          {thumbnailPreview && (
            <div className="relative max-w-md">
              <img
                src={thumbnailPreview}
                alt="Blog thumbnail preview"
                className="aspect-video w-full rounded-lg border object-cover"
              />

              <button
                type="button"
                onClick={() => {
                  if (thumbnailPreview) {
                    URL.revokeObjectURL(thumbnailPreview);
                  }

                  setThumbnail(null);
                  setThumbnailPreview(null);
                }}
                className="mt-2 text-sm text-destructive"
              >
                Remove thumbnail
              </button>
            </div>
          )}
        </div>

        {/* Blog Content */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Blog Content</label>

          <BlogEditor
            content={content}
            onChange={(value) =>
              setValue("content", value, {
                shouldValidate: true,
                shouldDirty: true,
              })
            }
          />

          {errors.content && (
            <p className="text-sm text-destructive">
              {errors.content.message}
            </p>
          )}
        </div>

        {/* Submission Error */}
        {submitError && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            {submitError}
          </div>
        )}

        {/* Submit */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            disabled={isSubmitting}
            className="rounded-lg border px-6 py-3 text-sm font-medium hover:bg-muted disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Saving Draft..." : "Save as Draft"}
          </button>
        </div>
      </form>
    </div>
  );
}