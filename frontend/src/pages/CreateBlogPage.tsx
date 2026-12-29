import { useEffect, useState } from "react";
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

const MAX_TAGS = 5;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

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
  const [preview, setPreview] = useState<string | null>(null);
  const [thumbnailError, setThumbnailError] = useState<string | null>(null);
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

  const selectedTags = useWatch({ control, name: "tagIds" }) ?? [];
  const content = useWatch({ control, name: "content" });

  // Create the preview URL and release it when the file changes
  useEffect(() => {
    if (!thumbnail) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(thumbnail);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [thumbnail]);

  const handleThumbnailChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!IMAGE_TYPES.includes(file.type)) {
      setThumbnailError("Only JPG, PNG and WEBP images are allowed.");
    } else if (file.size > 5 * 1024 * 1024) {
      setThumbnailError("Thumbnail must be smaller than 5 MB.");
    } else {
      setThumbnailError(null);
      setThumbnail(file);
    }
  };

  const toggleTag = (id: (typeof selectedTags)[number]) => {
    const next = selectedTags.includes(id)
      ? selectedTags.filter((tagId) => tagId !== id)
      : [...selectedTags, id];

    setValue("tagIds", next, { shouldValidate: true, shouldDirty: true });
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
  const hasErrors = Object.keys(errors).length > 0;

  const selectClass =
    "w-full rounded-lg border bg-background px-3 py-2.5 text-sm focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mx-auto w-full max-w-6xl px-4 pt-8"
    >
      <h1 className="mb-6 text-sm font-medium text-muted-foreground">
        New blog
      </h1>

      <div className="grid gap-10 pb-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {/* Writing column */}
        <main className="min-w-0 space-y-4">
          <input
            aria-label="Blog title"
            placeholder="Title"
            {...register("title")}
            className="w-full border-0 bg-transparent font-serif text-4xl font-bold tracking-tight outline-none placeholder:text-muted-foreground/50 sm:text-5xl"
          />
          <FieldError message={errors.title?.message} />

          <textarea
            aria-label="Description"
            rows={2}
            placeholder="Add a short description"
            {...register("description")}
            className="w-full resize-y border-0 border-b bg-transparent pb-4 text-lg text-muted-foreground outline-none focus:border-primary"
          />
          <FieldError message={errors.description?.message} />

          <BlogEditor
            content={content}
            onChange={(value) =>
              setValue("content", value, {
                shouldValidate: true,
                shouldDirty: true,
              })
            }
          />
          <FieldError message={errors.content?.message} />
        </main>

        {/* Settings column */}
        <aside className="space-y-7 lg:border-l lg:pl-8">
          <div className="space-y-2">
            <p className="text-sm font-medium">Thumbnail</p>

            <label className="grid aspect-video cursor-pointer place-items-center overflow-hidden rounded-xl border border-dashed text-center text-sm text-muted-foreground hover:bg-muted focus-within:ring-2 focus-within:ring-ring">
              {preview ? (
                <img
                  src={preview}
                  alt="Thumbnail preview. Select to replace."
                  className="size-full object-cover"
                />
              ) : (
                <span>
                  Choose an image
                  <br />
                  <span className="text-xs">JPG, PNG or WEBP, up to 5 MB</span>
                </span>
              )}
              <input
                type="file"
                accept={IMAGE_TYPES.join(",")}
                onChange={handleThumbnailChange}
                className="sr-only"
              />
            </label>

            {thumbnail && (
              <button
                type="button"
                onClick={() => setThumbnail(null)}
                className="text-sm text-destructive"
              >
                Remove thumbnail
              </button>
            )}
            <FieldError message={thumbnailError ?? undefined} />
          </div>

          <div className="space-y-2">
            <label htmlFor="categoryId" className="text-sm font-medium">
              Category
            </label>
            <select
              id="categoryId"
              {...register("categoryId", { valueAsNumber: true })}
              disabled={isCategoriesLoading || isCategoriesError}
              className={selectClass}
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
            <FieldError
              message={
                isCategoriesError
                  ? "Failed to load categories."
                  : errors.categoryId?.message
              }
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">
              Tags ({selectedTags.length}/{MAX_TAGS})
            </legend>

            {isTagsLoading && (
              <p className="text-sm text-muted-foreground">Loading tags...</p>
            )}
            {!isTagsLoading && !isTagsError && tags.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No tags available.
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => {
                const selected = selectedTags.includes(tag.id);

                return (
                  <button
                    key={tag.id}
                    type="button"
                    aria-pressed={selected}
                    disabled={!selected && selectedTags.length >= MAX_TAGS}
                    onClick={() => toggleTag(tag.id)}
                    className={`rounded-full border px-3 py-1 text-sm disabled:opacity-40 ${
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "hover:bg-muted"
                    }`}
                  >
                    {tag.name}
                  </button>
                );
              })}
            </div>
            <FieldError
              message={
                isTagsError ? "Failed to load tags." : errors.tagIds?.message
              }
            />
          </fieldset>

          <div className="space-y-2">
            <label htmlFor="visibility" className="text-sm font-medium">
              Visibility
            </label>
            <select
              id="visibility"
              {...register("visibility")}
              className={selectClass}
            >
              <option value="PUBLIC">Public</option>
              <option value="PRIVATE">Private</option>
            </select>
            <FieldError message={errors.visibility?.message} />
          </div>
        </aside>
      </div>

      {/* Actions stay in reach while writing */}
      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-3 border-t bg-background py-4">
        <p role="status" className="mr-auto text-sm text-destructive">
          {submitError ?? (hasErrors ? "Check the highlighted fields." : "")}
        </p>

        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          disabled={isSubmitting}
          className="rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {isSubmitting ? "Saving draft..." : "Save draft"}
        </button>
      </div>
    </form>
  );
}