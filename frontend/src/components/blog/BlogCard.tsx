import { Link } from "react-router-dom";
import { Eye, ImageIcon } from "lucide-react";

import {
    Avatar,
    AvatarImage,
    AvatarFallback
} from "@/components/ui/avatar";

import type { Blog } from "@/types/blog.types";

interface BlogCardProps {
    blog: Blog;
}

export default function BlogCard({ blog }: BlogCardProps) {
    const blogUrl = `/blog/${blog.slug}`;

    return (
        <article className="group flex h-full flex-col">
            {/* Duplicate of the title link, so hidden from keyboard and screen readers */}
            <Link to={blogUrl} tabIndex={-1} aria-hidden="true">
                <div className="aspect-[4/3] overflow-hidden rounded-lg bg-muted">
                    {blog.thumbnailUrl ? (
                        <img
                            src={blog.thumbnailUrl}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
                        />
                    ) : (
                        <div className="flex h-full items-center justify-center">
                            <ImageIcon className="size-8 text-muted-foreground" />
                        </div>
                    )}
                </div>
            </Link>

            <p className="mt-4 text-sm font-medium text-muted-foreground">
                {blog.category.name}
            </p>

            <h3 className="mt-1 line-clamp-2 text-xl font-semibold leading-snug tracking-tight">
                <Link
                    to={blogUrl}
                    className="decoration-2 underline-offset-4 hover:underline"
                >
                    {blog.title}
                </Link>
            </h3>

            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                {blog.description || "No description available."}
            </p>

            {blog.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {blog.tags.slice(0, 3).map((tag) => (
                        <span key={tag.id}>#{tag.name}</span>
                    ))}
                </div>
            )}

            {/* mt-auto keeps author rows aligned across a grid row */}
            <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                <Link
                    to={`/profile/${blog.author.username}`}
                    className="flex min-w-0 items-center gap-2.5"
                >
                    <Avatar className="size-9">
                        <AvatarImage
                            src={blog.author.profile?.avatarUrl ?? undefined}
                            alt=""
                        />
                        <AvatarFallback>
                            {blog.author.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                    </Avatar>

                    <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                            {blog.author.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                            {new Date(blog.createdAt).toLocaleDateString(undefined, {
                                day: "numeric",
                                month: "short",
                                year: "numeric"
                            })}
                        </p>
                    </div>
                </Link>

                <div className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                    <Eye className="size-4" />
                    {blog.views.toLocaleString()}
                    <span className="sr-only">views</span>
                </div>
            </div>
        </article>
    );
}