import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";

import {
  updateBlogSchema,
  type UpdateBlogFormValues,
} from "@/schemas/blog.schemas";

import { useBlogMutations } from "@/hooks/mutations/useBlogMutations";
import { useCategories } from "@/hooks/queries/useCategories";
import { useTags } from "@/hooks/queries/useTags";

import { blogService } from "@/services/blog.service";
import BlogEditor from "@/components/blog/BlogEditor";

export default function EditBlogPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const blogId = Number(id);

  const { updateBlog, uploadThumbnail } = useBlogMutations();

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
  const [currentThumbnail, setCurrentThumbnail] = useState<string | null>(
    null
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isLoadingBlog, setIsLoadingBlog] = useState(true);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors },
  } = useForm<
    z.input<typeof updateBlogSchema>,
    unknown,
    UpdateBlogFormValues
  >({
    resolver: zodResolver(updateBlogSchema),
    defaultValues: {
      title: "",
      description: "",
      content: "",
      categoryId: undefined,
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

  useEffect(() => {
    if (!id || !Number.isInteger(blogId) || blogId <= 0) {
      return;
    }

    let cancelled = false;

    const fetchBlog = async () => {
      try {
        setIsLoadingBlog(true);

        // This assumes your service supports fetching an owned blog by ID.
        const response = await blogService.getMyBlogById(blogId);

        if (cancelled) return;

        const blog = response;

        reset({
          title: blog?.title,
          description: blog?.description ?? undefined,
          content: blog?.content,
          categoryId: blog?.category.id,
          tagIds: blog?.tags.map((tag: { id: number }) => tag.id),
          visibility: blog?.visibility,
        });

        setCurrentThumbnail(blog?.thumbnailUrl ?? null);
      } catch (error) {
        console.error("Failed to load blog:", error);
        if (!cancelled) {
          setSubmitError("Failed to load blog.");
        }
      } finally {
        if (!cancelled) {
          setIsLoadingBlog(false);
        }
      }
    };

    void fetchBlog();

    return () => {
      cancelled = true;
    };
  }, [id, blogId, reset]);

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

    if (thumbnailPreview) {
      URL.revokeObjectURL(thumbnailPreview);
    }

    setThumbnailPreview(URL.createObjectURL(file));
  };

  const handleSubmitBlog = async (values: UpdateBlogFormValues) => {
    try {
      setSubmitError(null);

      await updateBlog.mutateAsync({
        id: blogId,
        payload: values,
      });

      if (thumbnail) {
        await uploadThumbnail.mutateAsync({
          id: blogId,
          file: thumbnail,
        });
      }

      navigate("/dashboard");
    } catch (error) {
      console.error("Failed to update blog:", error);
      setSubmitError("Failed to update blog. Please try again.");
    }
  };

  const isSubmitting =
    updateBlog.isPending || uploadThumbnail.isPending;

  if (!id || !Number.isInteger(blogId) || blogId <= 0) {
    return <p className="p-8 text-destructive">Invalid blog ID.</p>;
  }

  if (isLoadingBlog) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        Loading blog...
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Edit Blog</h1>
        <p className="mt-2 text-muted-foreground">
          Update your blog content and settings.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(handleSubmitBlog)}
        className="space-y-8"
      >
        <div className="space-y-2">
          <label htmlFor="title" className="text-sm font-medium">
            Blog Title
          </label>

          <input
            id="title"
            type="text"
            {...register("title")}
            className="w-full rounded-lg border bg-background px-4 py-3"
          />

          {errors.title && (
            <p className="text-sm text-destructive">
              {errors.title.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="description" className="text-sm font-medium">
            Description
          </label>

          <textarea
            id="description"
            rows={3}
            {...register("description")}
            className="w-full resize-y rounded-lg border bg-background px-4 py-3"
          />

          {errors.description && (
            <p className="text-sm text-destructive">
              {errors.description.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="categoryId" className="text-sm font-medium">
            Category
          </label>

          <select
            id="categoryId"
            {...register("categoryId", { valueAsNumber: true })}
            disabled={isCategoriesLoading || isCategoriesError}
            className="w-full rounded-lg border bg-background px-4 py-3"
          >
            <option value={0} disabled>
              Select a category
            </option>

            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>

          {errors.categoryId && (
            <p className="text-sm text-destructive">
              {errors.categoryId.message}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Tags</label>
            <span className="text-xs text-muted-foreground">
              {selectedTags?.length ?? 0}/5 selected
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

          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => {
              const isSelected = selectedTags?.includes(tag.id);
              const limitReached = (selectedTags?.length ?? 0) >= 5;

              return (
                <label
                  key={tag.id}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                    isSelected
                      ? "border-primary bg-primary/10"
                      : "hover:bg-muted"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    disabled={!isSelected && limitReached}
                    onChange={(event) => {
                      const updatedTags = event.target.checked
                        ? [...(selectedTags ?? []), tag.id]
                        : selectedTags?.filter(
                            (tagId) => tagId !== tag.id
                          );

                      setValue("tagIds", updatedTags ?? [], {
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

        <div className="space-y-2">
          <label htmlFor="visibility" className="text-sm font-medium">
            Visibility
          </label>

          <select
            id="visibility"
            {...register("visibility")}
            className="w-full rounded-lg border bg-background px-4 py-3"
          >
            <option value="PUBLIC">Public</option>
            <option value="PRIVATE">Private</option>
          </select>
        </div>

        <div className="space-y-3">
          <label htmlFor="thumbnail" className="text-sm font-medium">
            Blog Thumbnail
          </label>

          {thumbnailPreview ? (
            <img
              src={thumbnailPreview}
              alt="New thumbnail preview"
              className="aspect-video w-full max-w-md rounded-lg border object-cover"
            />
          ) : currentThumbnail ? (
            <img
              src={currentThumbnail}
              alt="Current blog thumbnail"
              className="aspect-video w-full max-w-md rounded-lg border object-cover"
            />
          ) : null}

          <input
            id="thumbnail"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleThumbnailChange}
            className="block w-full text-sm"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Blog Content</label>

          <BlogEditor
            content={content ? content : ""}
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

        {submitError && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            {submitError}
          </div>
        )}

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
            className="rounded-lg bg-primary px-6 py-3 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {isSubmitting ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}