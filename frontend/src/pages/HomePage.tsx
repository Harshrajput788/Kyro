import { useState } from "react";
import {
    Search,
    ChevronLeft,
    ChevronRight
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import BlogCard from "@/components/blog/BlogCard";
import BlogCardSkeleton from "@/components/blog/BlogCardSkeleton";

import { useBlogs } from "@/hooks/queries/useBlogs";
import { useCategories } from "@/hooks/queries/useCategories";
import { useDebounce } from "@/hooks/useDeboucnce";
import { getApiError } from "@/utils/getApiError";

import type { BlogSort } from "@/types/blog.types";

export default function HomePage() {
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [sort, setSort] = useState<BlogSort>("latest");
    const [page, setPage] = useState(1);

    const debouncedSearch = useDebounce(search.trim(), 400);

    const {
        data,
        isPending,
        isError,
        error,
        isFetching,
        isPlaceholderData,
        refetch
    } = useBlogs({
        search: debouncedSearch || undefined,
        category: category || undefined,
        sort,
        page,
        limit: 9
    });

    const {
        data: categories = [],
        isError: categoriesError,
        refetch: refetchCategories
    } = useCategories();

    const blogs = data?.data ?? [];
    const pagination = data?.pagination;

    return (
        <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">

            {/* Hero */}
            <section className="mb-10 space-y-4">
                <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
                    Discover new perspectives.
                </h1>

                <p className="max-w-xl text-muted-foreground">
                    Explore stories, ideas and knowledge shared
                    by the Kyro community.
                </p>
            </section>

            {/* Search and sorting */}
            <div className="mb-6 flex flex-col gap-4 md:flex-row">

                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                        placeholder="Search blogs..."
                        aria-label="Search blogs"
                        value={search}
                        className="pl-10"
                        onChange={(event) => {
                            setSearch(event.target.value);
                            setPage(1);
                        }}
                    />
                </div>

                <select
                    value={sort}
                    aria-label="Sort blogs"
                    onChange={(event) => {
                        setSort(event.target.value as BlogSort);
                        setPage(1);
                    }}
                    className="rounded-md border bg-background px-4 py-2 text-sm"
                >
                    <option value="latest">Latest</option>
                    <option value="oldest">Oldest</option>
                    <option value="popular">Most popular</option>
                </select>
            </div>

            {/* Categories */}
            <div className="mb-8 flex gap-2 overflow-x-auto pb-2">

                <Button
                    variant={category === "" ? "default" : "outline"}
                    onClick={() => {
                        setCategory("");
                        setPage(1);
                    }}
                >
                    All
                </Button>

                {categories.map((item) => (
                    <Button
                        key={item.id}
                        variant={
                            category === item.slug
                                ? "default"
                                : "outline"
                        }
                        onClick={() => {
                            setCategory(item.slug);
                            setPage(1);
                        }}
                    >
                        {item.name}
                    </Button>
                ))}
            </div>

            {categoriesError && (
                <div className="mb-4 text-sm text-muted-foreground">
                    Unable to load categories.{" "}
                    <button
                        className="underline"
                        onClick={() => refetchCategories()}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Results */}
            {isFetching && !isPending && (
                <p className="mb-4 text-sm text-muted-foreground">
                    Updating results...
                </p>
            )}

            {isPending ? (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 9 }, (_, index) => (
                        <BlogCardSkeleton key={index} />
                    ))}
                </div>
            ) : isError ? (
                <div className="py-20 text-center">
                    <p className="mb-4 text-red-500">
                        {getApiError(error)}
                    </p>

                    <Button onClick={() => refetch()}>
                        Try again
                    </Button>
                </div>
            ) : blogs.length === 0 ? (
                <div className="py-20 text-center">
                    <h2 className="text-xl font-semibold">
                        No blogs found
                    </h2>

                    <p className="mt-2 text-muted-foreground">
                        Try changing your search or filters.
                    </p>

                    <Button
                        variant="outline"
                        className="mt-4"
                        onClick={() => {
                            setSearch("");
                            setCategory("");
                            setSort("latest");
                            setPage(1);
                        }}
                    >
                        Clear filters
                    </Button>
                </div>
            ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {blogs.map((blog) => (
                        <BlogCard key={blog.id} blog={blog} />
                    ))}
                </div>
            )}

            {/* Pagination */}
            {!isError && pagination && pagination.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-4">

                    <Button
                        variant="outline"
                        disabled={
                            !pagination.hasPreviousPage ||
                            isPlaceholderData ||
                            isFetching
                        }
                        onClick={() =>
                            setPage((previous) =>
                                Math.max(1, previous - 1)
                            )
                        }
                    >
                        <ChevronLeft className="size-4" />
                        Previous
                    </Button>

                    <span className="text-sm text-muted-foreground">
                        Page {pagination.page} of {pagination.totalPages}
                    </span>

                    <Button
                        variant="outline"
                        disabled={
                            !pagination.hasNextPage ||
                            isPlaceholderData ||
                            isFetching
                        }
                        onClick={() =>
                            setPage((previous) => previous + 1)
                        }
                    >
                        Next
                        <ChevronRight className="size-4" />
                    </Button>

                </div>
            )}
        </div>
    );
}