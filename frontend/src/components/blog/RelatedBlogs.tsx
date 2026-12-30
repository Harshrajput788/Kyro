import { Link } from "react-router-dom";
import { useRelatedBlogs } from "@/hooks/queries/useBlogDetails";

interface RelatedBlogsProps {
  slug: string;
}

export default function RelatedBlogs({ slug }: RelatedBlogsProps) {
  const { data: blogs = [], isLoading, isError } = useRelatedBlogs(slug);
  const [lead, ...rest] = blogs;

  return (
    <section className="mt-20 border-t-2 border-foreground pt-6">
      <h2 className="mb-8 font-serif text-3xl font-semibold tracking-tight">
        Keep reading
      </h2>

      {isLoading && (
        <div className="grid animate-pulse gap-8 motion-reduce:animate-none md:grid-cols-5">
          <div className="aspect-[16/10] rounded-lg bg-muted md:col-span-3" />
          <div className="space-y-4 md:col-span-2">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-20 rounded bg-muted" />
            ))}
          </div>
        </div>
      )}

      {isError && (
        <p className="text-sm text-destructive">
          Related articles didn’t load. Refresh the page to try again.
        </p>
      )}

      {!isLoading && !isError && !lead && (
        <p className="text-muted-foreground">
          No related articles yet.{" "}
          <Link to="/" className="text-primary underline underline-offset-4">
            Browse all blogs
          </Link>
        </p>
      )}

      {!isLoading && !isError && lead && (
        <div className="grid gap-10 md:grid-cols-5">
          {/* Lead story */}
          <Link
            to={`/blog/${lead.slug}`}
            className={`group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              rest.length ? "md:col-span-3" : "md:col-span-5"
            }`}
          >
            {lead.thumbnailUrl && (
              <img
                src={lead.thumbnailUrl}
                alt=""
                loading="lazy"
                className="mb-5 aspect-[16/10] w-full rounded-lg object-cover"
              />
            )}
            <h3 className="font-serif text-2xl font-semibold leading-snug underline-offset-4 group-hover:underline sm:text-3xl">
              {lead.title}
            </h3>
            <p className="mt-3 line-clamp-3 text-muted-foreground">
              {lead.description}
            </p>
            <p className="mt-4 text-sm text-muted-foreground">
              @{lead.author.username}, {lead.views.toLocaleString("en-IN")} views
            </p>
          </Link>

          {/* Remaining stories */}
          {rest.length > 0 && (
            <ul className="divide-y md:col-span-2">
              {rest.map((blog) => (
                <li key={blog.id} className="py-5 first:pt-0">
                  <Link
                    to={`/blog/${blog.slug}`}
                    className="group flex items-start gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="min-w-0 flex-1">
                      <h3 className="line-clamp-3 font-serif text-lg font-semibold leading-snug underline-offset-4 group-hover:underline">
                        {blog.title}
                      </h3>
                      <p className="mt-2 text-sm text-muted-foreground">
                        @{blog.author.username}, {blog.views.toLocaleString("en-IN")} views
                      </p>
                    </div>
                    {blog.thumbnailUrl && (
                      <img
                        src={blog.thumbnailUrl}
                        alt=""
                        loading="lazy"
                        className="h-20 w-20 shrink-0 rounded-md object-cover"
                      />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}