import { Link } from "react-router-dom";
import { Eye, ImageIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import {
    Avatar,
    AvatarImage,
    AvatarFallback
} from "@/components/ui/avatar";

import type { Blog } from "@/types/blog.types";

interface BlogCardProps {
    blog: Blog;
}

export default function BlogCard({
    blog
}: BlogCardProps) {
    return (
        <article className="overflow-hidden rounded-xl border bg-card">

            <Link to={`/blog/${blog.slug}`}>
                <div className="aspect-video overflow-hidden bg-muted">

                    {blog.thumbnailUrl ? (
                        <img
                            src={blog.thumbnailUrl}
                            alt={blog.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                        />
                    ) : (
                        <div className="flex h-full items-center justify-center">
                            <ImageIcon className="size-10 text-muted-foreground" />
                        </div>
                    )}

                </div>
            </Link>

            <div className="space-y-4 p-5">

                <Badge variant="secondary">
                    {blog.category.name}
                </Badge>

                <Link to={`/blog/${blog.slug}`}>
                    <h2 className="line-clamp-2 text-xl font-semibold hover:underline">
                        {blog.title}
                    </h2>
                </Link>

                <p className="line-clamp-2 text-sm text-muted-foreground">
                    {blog.description || "No description available."}
                </p>

                <div className="flex flex-wrap gap-2">
                    {blog.tags.slice(0, 3).map((tag) => (
                        <Badge key={tag.id} variant="outline">
                            #{tag.name}
                        </Badge>
                    ))}
                </div>

                <div className="flex items-center justify-between border-t pt-4">

                    <Link
                        to={`/profile/${blog.author.username}`}
                        className="flex items-center gap-2"
                    >
                        <Avatar className="size-8">
                            <AvatarImage
                                src={
                                    blog.author.profile?.avatarUrl
                                    ?? undefined
                                }
                            />

                            <AvatarFallback>
                                {blog.author.name.charAt(0).toUpperCase()}
                            </AvatarFallback>
                        </Avatar>

                        <div>
                            <p className="text-sm font-medium">
                                {blog.author.name}
                            </p>

                            <p className="text-xs text-muted-foreground">
                                {new Date(
                                    blog.publishedAt
                                ).toLocaleDateString()}
                            </p>
                        </div>
                    </Link>

                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Eye className="size-4" />
                        {blog.views}
                    </div>

                </div>
            </div>
        </article>
    );
}