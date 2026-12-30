import { Link, useParams } from "react-router-dom";
import DOMPurify from "dompurify";
import { ArrowLeft, UserRound } from "lucide-react";

import RelatedBlogs from "@/components/blog/RelatedBlogs";
import { useTrackBlogView } from "@/hooks/mutations/useTrackBlogView";
import { useBlogDetails } from "@/hooks/queries/useBlogDetails";

const focusRing =
  "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background";

function formatDate(date: string | null) {
  if (!date) return "Not published";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function BlogDetailsSkeleton() {
  return (
    <div className="mx-auto max-w-3xl animate-pulse space-y-6 px-5 py-12 motion-reduce:animate-none">
      <div className="h-4 w-24 rounded bg-muted" />
      <div className="h-14 w-full rounded bg-muted" />
      <div className="h-14 w-2/3 rounded bg-muted" />
      <div className="h-5 w-1/2 rounded bg-muted" />
      <div className="aspect-[16/9] rounded-lg bg-muted" />
    </div>
  );
}

export default function BlogDetailsPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { data: blog, isLoading, isError, error } = useBlogDetails(slug);

  useTrackBlogView(blog?.slug ?? "");

  if (isLoading) return <BlogDetailsSkeleton />;

  if (isError || !blog) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-start justify-center px-5">
        <h1 className="font-serif text-4xl font-semibold">Blog not found</h1>
        <p className="mt-3 text-muted-foreground">
          {error instanceof Error
            ? error.message
            : "This blog may have been removed or is unavailable."}
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground"
        >
          <ArrowLeft size={16} />
          Back to home
        </Link>
      </div>
    );
  }

  const tags = blog.tags.map((item) => ("tag" in item ? item.tag : item));
  const sanitizedContent = DOMPurify.sanitize(blog.content);
  const { author } = blog;

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-5 py-8 sm:py-12">
        <article>
          <header className="mx-auto max-w-3xl">
            <nav className="mb-10 flex items-center justify-between gap-4 text-sm">
              <Link
                to="/"
                className={`inline-flex items-center gap-2 text-muted-foreground hover:text-foreground ${focusRing}`}
              >
                <ArrowLeft size={16} />
                All blogs
              </Link>
              {blog.category && (
                <Link
                  to={`/?category=${encodeURIComponent(blog.category.slug)}`}
                  className={`font-medium text-primary underline-offset-4 hover:underline ${focusRing}`}
                >
                  {blog.category.name}
                </Link>
              )}
            </nav>

            <h1 className="text-balance font-serif text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              {blog.title}
            </h1>

            <p className="mt-6 text-xl leading-relaxed text-muted-foreground">
              {blog.description}
            </p>

            <Link
              to={`/profile/${author.username}`}
              className={`mt-8 inline-flex items-center gap-3 ${focusRing}`}
            >
              {author.profile?.avatarUrl ? (
                <img
                  src={author.profile.avatarUrl}
                  alt=""
                  className="h-12 w-12 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                  <UserRound size={20} />
                </span>
              )}
              <span>
                <span className="block font-medium">{author.name}</span>
                <span className="block text-sm text-muted-foreground">
                  @{author.username}
                </span>
              </span>
            </Link>

            <div className="mt-6 flex flex-wrap justify-between gap-2 border-t-2 border-foreground pt-3 text-sm text-muted-foreground">
              <span>{formatDate(blog.publishedAt)}</span>
              <span>{blog.views.toLocaleString("en-IN")} views</span>
            </div>
          </header>

          {blog.thumbnailUrl && (
            <img
              src={blog.thumbnailUrl}
              alt={blog.title}
              className="mt-10 aspect-[16/9] w-full rounded-lg object-cover"
            />
          )}

          <div
            className="prose prose-neutral mx-auto mt-12 max-w-[68ch] font-serif dark:prose-invert sm:prose-lg prose-headings:font-sans prose-headings:tracking-tight prose-a:text-primary prose-blockquote:border-primary prose-img:rounded-lg"
            dangerouslySetInnerHTML={{ __html: sanitizedContent }}
          />

          {tags.length > 0 && (
            <footer className="mx-auto mt-12 max-w-3xl border-t pt-6">
              <ul aria-label="Topics" className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <li
                    key={tag.id}
                    className="rounded-md bg-muted px-3 py-1.5 text-sm"
                  >
                    #{tag.name}
                  </li>
                ))}
              </ul>
            </footer>
          )}
        </article>

        <RelatedBlogs slug={blog.slug} />
      </div>
    </main>
  );
}