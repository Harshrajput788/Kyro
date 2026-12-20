import { Link } from "react-router-dom";
import { Eye, ArrowRight } from "lucide-react";
import { useRelatedBlogs } from "@/hooks/queries/useBlogDetails";

interface RelatedBlogsProps {
  slug: string;
}

export default function RelatedBlogs({ slug }: RelatedBlogsProps) {
  const {
    data: blogs = [],
    isLoading,
    isError,
  } = useRelatedBlogs(slug);

  return (
    <section className="mt-16 border-t pt-10">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-2xl font-bold">Related Articles</h2>
        <span className="text-sm text-muted-foreground">
          You might also like
        </span>
      </div>

      {isLoading && (
        <div className="grid gap-6 sm:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="animate-pulse space-y-3 rounded-xl border p-4"
            >
              <div className="aspect-video rounded-lg bg-muted" />
              <div className="h-5 w-3/4 rounded bg-muted" />
              <div className="h-4 w-full rounded bg-muted" />
            </div>
          ))}
        </div>
      )}

      {isError && (
        <p className="text-sm text-destructive">
          Unable to load related articles.
        </p>
      )}

      {!isLoading && !isError && blogs.length === 0 && (
        <p className="text-muted-foreground">
          No related articles available.
        </p>
      )}

      {!isLoading && !isError && blogs.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2">
          {blogs.map((blog) => (
            <Link
              key={blog.id}
              to={`/blog/${blog.slug}`}
              className="group overflow-hidden rounded-xl border transition-all hover:-translate-y-1 hover:border-primary"
            >
              {blog.thumbnailUrl ? (
                <img
                  src={blog.thumbnailUrl}
                  alt={blog.title}
                  loading="lazy"
                  className="aspect-video w-full object-cover"
                />
              ) : (
                <div className="flex aspect-video items-center justify-center bg-muted">
                  <span className="text-muted-foreground">
                    No thumbnail
                  </span>
                </div>
              )}

              <div className="space-y-3 p-5">
                <h3 className="line-clamp-2 text-lg font-semibold transition-colors group-hover:text-primary">
                  {blog.title}
                </h3>

                <p className="line-clamp-2 text-sm text-muted-foreground">
                  {blog.description}
                </p>

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>@{blog.author.username}</span>

                  <span className="flex items-center gap-1">
                    <Eye size={14} />
                    {blog.views}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-sm font-medium text-primary">
                  Read article
                  <ArrowRight
                    size={15}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}