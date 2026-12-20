import { Link } from "react-router-dom";
import { FileText, PenLine, Plus } from "lucide-react";

import BlogStats from "@/components/dashboard/BlogState";
import MyBlogsList from "@/components/dashboard/MyBlogsList";

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">

        {/* Dashboard Header */}
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileText size={16} />
              <span>Blog Management</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Author Dashboard
            </h1>

            <p className="text-muted-foreground">
              Create, manage and track all your blog articles in one place.
            </p>
          </div>

          <Link
            to="/blog/create"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <Plus size={18} />
            Create New Blog
          </Link>
        </header>

        {/* Blog Statistics */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">
            Overview
          </h2>

          <BlogStats />
        </section>

        {/* Blog Management */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <PenLine size={20} className="text-muted-foreground" />

            <h2 className="text-xl font-semibold">
              Manage Your Blogs
            </h2>
          </div>

          <MyBlogsList />
        </section>

      </div>
    </main>
  );
}