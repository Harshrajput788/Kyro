import { useRef, useState } from "react";
import { Search, ChevronLeft, ChevronRight, X } from "lucide-react";

import { Button } from "@/components/ui/button";

import BlogCard from "@/components/blog/BlogCard";
import BlogCardSkeleton from "@/components/blog/BlogCardSkeleton";

import { useBlogs } from "@/hooks/queries/useBlogs";
import { useCategories } from "@/hooks/queries/useCategories";
import { useDebounce } from "@/hooks/useDeboucnce";
import { getApiError } from "@/utils/getApiError";

import type { BlogSort } from "@/types/blog.types";

const SORTS: { value: BlogSort; label: string }[] = [
    { value: "latest", label: "Latest" },
    { value: "oldest", label: "Oldest" },
    { value: "popular", label: "Popular" }
];

const GRID = "grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3";

export default function HomePage() {
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [sort, setSort] = useState<BlogSort>("latest");
    const [page, setPage] = useState(1);
    const resultsRef = useRef<HTMLElement>(null);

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
    const activeName =
        categories.find((item) => item.slug === category)?.name ??
        "All stories";

    const updateSearch = (value: string) => {
        setSearch(value);
        setPage(1);
    };

    const selectCategory = (slug: string) => {
        setCategory(slug);
        setPage(1);
    };

    const goToPage = (next: number) => {
        setPage(next);
        resultsRef.current?.scrollIntoView({ block: "start" });
    };

    const topics = [{ id: "all", slug: "", name: "All stories" }, ...categories];

    return (
        <div className="mx-auto max-w-7xl px-4 md:px-6">
            {/* Masthead: the search line is the focal point */}
            <header className="border-b py-12 md:py-20">
                <h1 className="max-w-3xl text-balance text-5xl font-semibold leading-none tracking-tighter md:text-7xl">
                    Discover new perspectives.
                </h1>
                <p className="mt-5 max-w-md text-lg text-muted-foreground">
                    Stories, ideas and knowledge shared by the Kyro community.
                </p>

                <div className="mt-10 flex max-w-2xl items-center gap-3 border-b-2 border-foreground/20 pb-3 transition-colors focus-within:border-foreground">
                    <Search className="size-6 shrink-0 text-muted-foreground" />
                    <input
                        value={search}
                        onChange={(event) => updateSearch(event.target.value)}
                        placeholder="Search blogs"
                        aria-label="Search blogs"
                        className="w-full bg-transparent text-xl outline-none placeholder:text-muted-foreground md:text-2xl"
                    />
                    {search && (
                        <button
                            type="button"
                            aria-label="Clear search"
                            onClick={() => updateSearch("")}
                            className="rounded-full p-1 text-muted-foreground hover:text-foreground"
                        >
                            <X className="size-5" />
                        </button>
                    )}
                </div>
            </header>

            <div className="grid gap-8 py-8 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-12">
                {/* Topics: scrolls sideways on mobile, sidebar on desktop */}
                <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
                    <nav
                        aria-label="Categories"
                        className="flex gap-1 overflow-x-auto pb-2 lg:flex-col lg:pb-0"
                    >
                        {topics.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                aria-pressed={category === item.slug}
                                onClick={() => selectCategory(item.slug)}
                                className={`shrink-0 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                                    category === item.slug
                                        ? "bg-foreground font-medium text-background"
                                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                                }`}
                            >
                                {item.name}
                            </button>
                        ))}
                    </nav>

                    {categoriesError && (
                        <p className="mt-2 text-sm text-muted-foreground">
                            Unable to load categories.{" "}
                            <button className="underline" onClick={() => refetchCategories()}>
                                Retry
                            </button>
                        </p>
                    )}
                </aside>

                <main ref={resultsRef} className="min-w-0 scroll-mt-24">
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-2xl font-semibold tracking-tight">
                                {activeName}
                            </h2>
                            <p role="status" className="h-5 text-sm text-muted-foreground">
                                {isFetching && !isPending ? "Updating results..." : ""}
                            </p>
                        </div>

                        <div role="group" aria-label="Sort blogs" className="flex rounded-full bg-muted p-1">
                            {SORTS.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    aria-pressed={sort === option.value}
                                    onClick={() => {
                                        setSort(option.value);
                                        setPage(1);
                                    }}
                                    className={`rounded-full px-4 py-1.5 text-sm ${
                                        sort === option.value
                                            ? "bg-background font-medium shadow-sm"
                                            : "text-muted-foreground hover:text-foreground"
                                    }`}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {isPending ? (
                        <div className={GRID}>
                            {Array.from({ length: 9 }, (_, index) => (
                                <BlogCardSkeleton key={index} />
                            ))}
                        </div>
                    ) : isError ? (
                        <div className="rounded-xl border border-dashed px-6 py-16 text-center">
                            <p className="mb-4 text-destructive">{getApiError(error)}</p>
                            <Button onClick={() => refetch()}>Try again</Button>
                        </div>
                    ) : blogs.length === 0 ? (
                        <div className="rounded-xl border border-dashed px-6 py-16 text-center">
                            <h3 className="text-xl font-semibold">No blogs found</h3>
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
                        <div className={`${GRID} transition-opacity ${isPlaceholderData ? "opacity-50" : ""}`}>
                            {blogs.map((blog) => (
                                <BlogCard key={blog.id} blog={blog} />
                            ))}
                        </div>
                    )}

                    {!isError && pagination && pagination.totalPages > 1 && (
                        <div className="my-10 flex items-center justify-between border-t pt-6">
                            <Button
                                variant="outline"
                                disabled={!pagination.hasPreviousPage || isFetching}
                                onClick={() => goToPage(Math.max(1, page - 1))}
                            >
                                <ChevronLeft className="size-4" />
                                Previous
                            </Button>
                            <span className="text-sm text-muted-foreground">
                                Page {pagination.page} of {pagination.totalPages}
                            </span>
                            <Button
                                variant="outline"
                                disabled={!pagination.hasNextPage || isFetching}
                                onClick={() => goToPage(page + 1)}
                            >
                                Next
                                <ChevronRight className="size-4" />
                            </Button>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}