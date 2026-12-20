import { Link, useParams } from "react-router-dom";
import DOMPurify from "dompurify";
import RelatedBlogs from "@/components/blog/RelatedBlogs";
import { useTrackBlogView } from "@/hooks/mutations/useTrackBlogView";

import {
  CalendarDays,
  Eye,
  ArrowLeft,
  UserRound,
  Tag,
} from "lucide-react";

import { useBlogDetails } from "@/hooks/queries/useBlogDetails";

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
    <div className="mx-auto max-w-5xl animate-pulse space-y-6 px-4 py-10">
      <div className="h-5 w-28 rounded bg-muted" />
      <div className="h-12 w-3/4 rounded bg-muted" />
      <div className="h-5 w-1/2 rounded bg-muted" />
      <div className="aspect-video rounded-xl bg-muted" />
      <div className="space-y-3">
        <div className="h-4 w-full rounded bg-muted" />
        <div className="h-4 w-full rounded bg-muted" />
        <div className="h-4 w-2/3 rounded bg-muted" />
      </div>
    </div>
  );
}

export default function BlogDetailsPage() {
  const { slug = "" } = useParams<{ slug: string }>();

  const {
    data: blog,
    isLoading,
    isError,
    error,
  } = useBlogDetails(slug);

  useTrackBlogView(blog?.slug ?? "");

  if (isLoading) {
    return <BlogDetailsSkeleton />;
  }

  if (isError || !blog) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <h1 className="text-3xl font-bold">Blog not found</h1>

        <p className="mt-2 text-muted-foreground">
          {error instanceof Error
            ? error.message
            : "This blog may have been removed or is unavailable."}
        </p>

        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-medium text-primary-foreground"
        >
          <ArrowLeft size={16} />
          Back to Home
        </Link>
      </div>
    );
  }

  const tags = blog.tags.map((item) =>
    "tag" in item ? item.tag : item
  );

  const sanitizedContent = DOMPurify.sanitize(blog.content);

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12">

        {/* Back Button */}
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft size={16} />
          Back to blogs
        </Link>

        {/* Article Header */}
        <header className="space-y-6">

          {/* Category */}
          {blog.category && (
            <Link
              to={`/?category=${encodeURIComponent(blog.category.slug)}`}
              className="inline-block rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary"
            >
              {blog.category.name}
            </Link>
          )}

          {/* Title */}
          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            {blog.title}
          </h1>

          {/* Description */}
          <p className="text-lg leading-relaxed text-muted-foreground">
            {blog.description}
          </p>

          {/* Author Information */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-y py-5">

            <Link
              to={`/profile/${blog.author.username}`}
              className="flex items-center gap-3"
            >
              {blog.author.profile?.avatarUrl ? (
                <img
                  src={blog.author.profile.avatarUrl}
                  alt={blog.author.name}
                  className="h-11 w-11 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <UserRound size={20} />
                </div>
              )}

              <div>
                <p className="font-semibold">{blog.author.name}</p>
                <p className="text-sm text-muted-foreground">
                  @{blog.author.username}
                </p>
              </div>
            </Link>

            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CalendarDays size={16} />
                {formatDate(blog.publishedAt)}
              </span>

              <span className="flex items-center gap-1.5">
                <Eye size={16} />
                {blog.views} views
              </span>
            </div>
          </div>
        </header>

        {/* Thumbnail */}
        {blog.thumbnailUrl && (
          <div className="mt-8 overflow-hidden rounded-xl">
            <img
              src={blog.thumbnailUrl}
              alt={blog.title}
              className="aspect-video w-full object-cover"
            />
          </div>
        )}

        {/* Article Content */}
        <article
          className="prose prose-neutral mt-10 max-w-none dark:prose-invert prose-headings:font-bold prose-a:text-primary prose-img:rounded-xl"
          dangerouslySetInnerHTML={{
            __html: sanitizedContent,
          }}
        />

        {/* Tags */}
        {tags.length > 0 && (
          <section className="mt-12 border-t pt-6">
            <div className="mb-4 flex items-center gap-2 font-semibold">
              <Tag size={18} />
              Topics
            </div>

            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span
                  key={tag.id}
                  className="rounded-full border px-3 py-1.5 text-sm text-muted-foreground"
                >
                  #{tag.name}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Related Blogs */}
        <RelatedBlogs slug={blog.slug} />

      </div>
    </main>
  );
}