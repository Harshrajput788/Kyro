import { FileText, Globe, FileEdit } from "lucide-react";
import { useMyBlogStats } from "@/hooks/queries/useMyBlogState";

export default function BlogStats() {
  const { data, isLoading, isError, refetch } = useMyBlogStats();

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-28 animate-pulse rounded-xl border bg-muted"
          />
        ))}
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-xl border p-5 text-center">
        <p className="text-sm text-destructive">
          Failed to load blog statistics.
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

  const stats = [
    {
      title: "Total Blogs",
      value: data.totalBlogs,
      icon: FileText,
    },
    {
      title: "Published",
      value: data.publishedBlogs,
      icon: Globe,
    },
    {
      title: "Drafts",
      value: data.draftBlogs,
      icon: FileEdit,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div key={stat.title} className="rounded-xl border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {stat.title}
              </p>
              <Icon size={20} className="text-muted-foreground" />
            </div>

            <h2 className="mt-3 text-3xl font-bold">
              {stat.value}
            </h2>
          </div>
        );
      })}
    </div>
  );
}