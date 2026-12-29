import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Eye, FileText } from "lucide-react";

import { useMyBlogs } from "@/hooks/queries/useMyBlogs";
import { useBlogMutations } from "@/hooks/mutations/useBlogMutations";

import type { BlogFilters } from "@/types/blog.types";

const control =
  "rounded-sm border bg-background text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const button = `${control} px-4 py-2 font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40`;

export default function MyBlogsList() {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<"latest" | "oldest" | "popular">("latest");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { deleteBlog,publishBlog,unpublishBlog } = useBlogMutations();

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

  const { data, isLoading, isError, isFetching, refetch } = useMyBlogs(filters);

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
      <div className="divide-y border-y">
        {[1, 2, 3].map((item) => (
          <div key={item} className="py-5">
            <div className="h-24 animate-pulse rounded-sm bg-muted" />
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-sm border p-8 text-center">
        <p className="text-destructive">Failed to load your blogs.</p>
        <button onClick={() => refetch()} className="mt-3 text-sm font-medium text-primary underline underline-offset-4">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search your blogs"
            aria-label="Search your blogs"
            className={`${control} w-full py-3 pl-10 pr-4`}
          />
        </div>

        <select
          value={sort}
          aria-label="Sort blogs"
          onChange={(event) => {
            setSort(event.target.value as typeof sort);
            setPage(1);
          }}
          className={`${control} px-4 py-3`}
        >
          <option value="latest">Latest</option>
          <option value="oldest">Oldest</option>
          <option value="popular">Most popular</option>
        </select>
      </div>

      {isFetching && <p className="text-xs text-muted-foreground">Updating blogs...</p>}

      {deleteError && (
        <p role="alert" className="border-l-4 border-destructive bg-destructive/5 p-3 text-sm text-destructive">
          {deleteError}
        </p>
      )}

      {blogs.length === 0 ? (
        <div className="rounded-sm border border-dashed py-16 text-center">
          <h3 className="font-serif text-xl">No blogs found</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            {debouncedSearch ? "Try another search." : "Create your first blog to see it here."}
          </p>
        </div>
      ) : (
        <ul className="divide-y border-y">
          {blogs.map((blog) => (
            <li key={blog.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center">
              {blog.thumbnailUrl ? (
                <img src={blog.thumbnailUrl} alt="" className="h-40 w-full rounded-sm object-cover sm:h-24 sm:w-36" />
              ) : (
                <div className="flex h-40 w-full items-center justify-center rounded-sm bg-muted sm:h-24 sm:w-36">
                  <FileText className="text-muted-foreground" />
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-2">
                <h3 className="break-words font-serif text-xl leading-snug">{blog.title}</h3>
                <p className="line-clamp-2 text-sm text-muted-foreground">{blog.description}</p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5 font-medium text-foreground">
                    <span
                      className={`h-2 w-2 rounded-full ${blog.status === "PUBLISHED" ? "bg-green-600" : "bg-yellow-500"}`}
                    />
                    {blog.status}
                  </span>
                  <span className="flex items-center gap-1">
                    <Eye size={14} />
                    {blog.views} views
                  </span>
                  <span>Updated {new Date(blog.updatedAt).toLocaleDateString("en-IN")}</span>
                  <span>{blog.visibility}</span>
                </div>
              </div>

              <div className="flex gap-2">
                {
                  blog.status === "DRAFT" ? 
                  <button
                  onClick={async () => { await publishBlog.mutateAsync(blog.id)}}
                  disabled={publishBlog.isPending}
                  className={button}
                >
                  Publish
                </button>
                  :
                  <button
                  onClick={async () => { await unpublishBlog.mutateAsync(blog.id)}}
                  disabled={unpublishBlog.isPending}
                  className={button}
                >
                  Unpublish
                </button>
                }
                <button
                  onClick={() => navigate(`/blog/edit/${blog.id}`)}
                  disabled={deleteBlog.isPending}
                  className={button}
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(blog.id, blog.title)}
                  disabled={deleteBlog.isPending}
                  className={`${button} text-destructive hover:bg-destructive/10`}
                >
                  {deletingId === blog.id ? "Deleting..." : "Delete"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages}
          </p>
          <div className="flex gap-2">
            <button disabled={!pagination.hasPreviousPage} onClick={() => setPage((c) => c - 1)} className={button}>
              Previous
            </button>
            <button disabled={!pagination.hasNextPage} onClick={() => setPage((c) => c + 1)} className={button}>
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}