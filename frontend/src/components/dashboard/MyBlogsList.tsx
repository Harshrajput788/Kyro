import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Eye, Edit, FileText, Trash2 } from "lucide-react";

import { useMyBlogs } from "@/hooks/queries/useMyBlogs";
import { useBlogMutations } from "@/hooks/mutations/useBlogMutations";

import type { BlogFilters } from "@/types/blog.types";

export default function MyBlogsList() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<"latest" | "oldest" | "popular">("latest");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { deleteBlog } = useBlogMutations();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  const filters: BlogFilters = {
    search: debouncedSearch || undefined,
    page,
    limit: 10,
    sort,
  };

  const {
    data,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useMyBlogs(filters);

  const blogs = data?.data ?? [];
  const pagination = data?.pagination;

  const handleDelete = async (id: number, title: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${title}"? This action cannot be undone from your dashboard.`
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setDeleteError(null);

      await deleteBlog.mutateAsync(id);

      // Avoid leaving the user on an empty page after deletion.
      if (blogs.length === 1 && page > 1) {
        setPage((current) => current - 1);
      }
    } catch (error) {
      console.error("Failed to delete blog:", error);
      setDeleteError("Failed to delete blog. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-28 animate-pulse rounded-xl border bg-muted"
          />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border p-8 text-center">
        <p className="text-destructive">
          Failed to load your blogs.
        </p>

        <button
          onClick={() => refetch()}
          className="mt-3 text-sm font-medium text-primary"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">My Blogs</h2>
          <p className="text-sm text-muted-foreground">
            Manage your articles and drafts.
          </p>
        </div>

        <button
          onClick={() => navigate("/blog/create")}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Create Blog
        </button>
      </div>

      {/* Search and Sort */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search your blogs..."
            className="w-full rounded-lg border bg-background py-3 pl-10 pr-4 text-sm outline-none focus:border-primary"
          />
        </div>

        <select
          value={sort}
          onChange={(event) => {
            setSort(event.target.value as typeof sort);
            setPage(1);
          }}
          className="rounded-lg border bg-background px-4 py-3 text-sm outline-none"
        >
          <option value="latest">Latest</option>
          <option value="oldest">Oldest</option>
          <option value="popular">Most Popular</option>
        </select>
      </div>

      {isFetching && (
        <p className="text-xs text-muted-foreground">
          Updating blogs...
        </p>
      )}

      {deleteError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {deleteError}
        </div>
      )}

      {/* Blog List */}
      {blogs.length === 0 ? (
        <div className="rounded-xl border py-16 text-center">
          <FileText
            size={40}
            className="mx-auto mb-4 text-muted-foreground"
          />

          <h3 className="font-semibold">No blogs found</h3>

          <p className="mt-2 text-sm text-muted-foreground">
            Create your first blog or try another search.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {blogs.map((blog) => (
            <div
              key={blog.id}
              className="flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center"
            >
              {/* Thumbnail */}
              {blog.thumbnailUrl ? (
                <img
                  src={blog.thumbnailUrl}
                  alt={blog.title}
                  className="h-28 w-full rounded-lg object-cover sm:w-40"
                />
              ) : (
                <div className="flex h-28 w-full items-center justify-center rounded-lg bg-muted sm:w-40">
                  <FileText className="text-muted-foreground" />
                </div>
              )}

              {/* Details */}
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">
                    {blog.title}
                  </h3>

                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      blog.status === "PUBLISHED"
                        ? "bg-green-500/10 text-green-600"
                        : "bg-yellow-500/10 text-yellow-600"
                    }`}
                  >
                    {blog.status}
                  </span>
                </div>

                <p className="line-clamp-2 text-sm text-muted-foreground">
                  {blog.description}
                </p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Eye size={14} />
                    {blog.views} views
                  </span>

                  <span>
                    {new Date(blog.updatedAt).toLocaleDateString("en-IN")}
                  </span>

                  <span>{blog.visibility}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => navigate(`/blog/edit/${blog.id}`)}
                  disabled={deleteBlog.isPending}
                  className="flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50"
                >
                  <Edit size={15} />
                  Edit
                </button>

                <button
                  onClick={() => handleDelete(blog.id, blog.title)}
                  disabled={deleteBlog.isPending}
                  className="flex items-center justify-center gap-2 rounded-lg border border-destructive/30 px-4 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {deletingId === blog.id ? (
                    <>
                      <Trash2 size={15} className="animate-pulse" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 size={15} />
                      Delete
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between border-t pt-5">
          <p className="text-sm text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages}
          </p>

          <div className="flex gap-2">
            <button
              disabled={!pagination.hasPreviousPage}
              onClick={() => setPage((current) => current - 1)}
              className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40"
            >
              Previous
            </button>

            <button
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}