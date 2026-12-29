import { Link } from "react-router-dom";
import { Plus } from "lucide-react";

import BlogStats from "@/components/dashboard/BlogState";
import MyBlogsList from "@/components/dashboard/MyBlogsList";

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {/* Header: title on the left, a blank sheet to start writing on the right */}
        <header className="grid gap-8 border-b-2 border-foreground pb-8 md:grid-cols-[1fr_20rem] md:items-end">
          <div className="space-y-3">
            <h1 className="font-serif text-4xl font-medium leading-none tracking-tight sm:text-6xl">
              Your writing desk
            </h1>
            <p className="max-w-md text-base leading-relaxed text-muted-foreground">
              Write new articles, edit existing ones and see how they are doing.
            </p>
          </div>

          <Link
            to="/blog/create"
            className="group relative block overflow-hidden rounded-sm border bg-card p-5 text-card-foreground transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {/* Ruled lines, like an empty page */}
            <span aria-hidden="true" className="mb-6 block space-y-3">
              <span className="block h-px w-full bg-border" />
              <span className="block h-px w-full bg-border" />
              <span className="block h-px w-2/3 bg-border transition-all duration-300 group-hover:w-full group-hover:bg-primary motion-reduce:transition-none" />
            </span>

            <span className="flex items-center justify-between gap-3">
              <span className="font-serif text-xl">Create new blog</span>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Plus size={20} aria-hidden="true" />
              </span>
            </span>
          </Link>
        </header>

        {/* Statistics */}
        <section aria-labelledby="overview-heading" className="py-8">
          <h2 id="overview-heading" className="mb-4 font-serif text-2xl">
            Overview
          </h2>
          <BlogStats />
        </section>

        {/* Blog list */}
        <section aria-labelledby="blogs-heading" className="border-t pt-8">
          <h2 id="blogs-heading" className="mb-5 font-serif text-2xl">
            Your blogs
          </h2>
          <MyBlogsList />
        </section>
      </div>
    </main>
  );
}