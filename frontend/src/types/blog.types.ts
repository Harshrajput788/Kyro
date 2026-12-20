export interface Category {
    id: number;
    name: string;
    slug: string;
}

export interface Tag {
    id: number;
    name: string;
    slug: string;
}

export interface BlogAuthor {
    id: number;
    name: string;
    username: string;
    profile: {
        avatarUrl: string | null;
    } | null;
}

export interface Blog {
    id: number;
    title: string;
    slug: string;
    description: string | null;
    content:string;
    thumbnailUrl: string | null;
    views: number;
    status:"PUBLISHED" | "DRAFT",
    visibility:"PUBLIC"|"PRIVATE",
    publishedAt: string;
    createdAt: string;
    updatedAt: string;
    author: BlogAuthor;
    category: Category;
    tags: Tag[];
}

export type BlogSort = "latest" | "oldest" | "popular";

export interface BlogFilters {
    search?: string;
    category?: string;
    tags?: string;
    sort?: BlogSort;
    page?: number;
    limit?: number;
}