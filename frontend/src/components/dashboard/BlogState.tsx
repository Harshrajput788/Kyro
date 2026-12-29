import { useMyBlogStats } from "@/hooks/queries/useMyBlogState";

export default function BlogStats() {
  const { data, isLoading, isError, refetch } = useMyBlogStats();

  if (isLoading) {
    return <div className="h-24 animate-pulse rounded-sm border bg-muted" />;
  }

  if (isError || !data) {
    return (
      <div className="rounded-sm border p-5 text-center">
        <p className="text-sm text-destructive">Failed to load blog statistics.</p>
        <button onClick={() => refetch()} className="mt-3 text-sm font-medium text-primary underline underline-offset-4">
          Try again
        </button>
      </div>
    );
  }

  const stats = [
    { title: "Total blogs", value: data.totalBlogs },
    { title: "Published", value: data.publishedBlogs },
    { title: "Drafts", value: data.draftBlogs },
  ];

  return (
    <dl className="grid grid-cols-3 divide-x rounded-sm border bg-card text-card-foreground">
      {stats.map((stat) => (
        <div key={stat.title} className="flex flex-col-reverse gap-1 p-4 sm:p-6">
          <dt className="text-sm text-muted-foreground">{stat.title}</dt>
          <dd className="font-serif text-3xl tabular-nums sm:text-5xl">{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}