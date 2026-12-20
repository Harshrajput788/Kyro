import { api } from "@/config/axios";
import type { ApiResponse } from "@/types/api.types";

export interface BlogTagDetails {
  id: number;
  name: string;
  slug: string;
}

export interface BlogDetails {
  id: number;
  title: string;
  slug: string;
  description: string;
  content: string;
  thumbnailUrl: string | null;
  views: number;
  status: "DRAFT" | "PUBLISHED";
  visibility: "PUBLIC" | "PRIVATE";
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  author: {
    id: number;
    name: string;
    username: string;
    profile: {
      avatarUrl: string | null;
    } | null;
  };
  category: {
    id: number;
    name: string;
    slug: string;
  } | null;
  tags: Array<BlogTagDetails | { tag: BlogTagDetails }>;
}

export interface RelatedBlog {
  id: number;
  title: string;
  slug: string;
  description: string;
  thumbnailUrl: string | null;
  views: number;
  publishedAt: string | null;
  author: {
    name: string;
    username: string;
    profile: {
      avatarUrl: string | null;
    } | null;
  };
}

export const blogDetailsService = {
  getBlogBySlug: async (slug: string) => {
    const { data } = await api.get<ApiResponse<BlogDetails>>(
      `/blog/${encodeURIComponent(slug)}`
    );

    if (!data.data) {
      throw new Error("Blog not found");
    }

    return data.data;
  },

  getRelatedBlogs: async (slug: string) => {
    const { data } = await api.get<ApiResponse<RelatedBlog[]>>(
      `/blog/${encodeURIComponent(slug)}/related`,
      { params: { limit: 4 } }
    );

    return data.data ?? [];
  },

  recordView: async (slug: string) => {
    const { data } = await api.post<ApiResponse<unknown>>(
      `/blog/${encodeURIComponent(slug)}/view`
    );

    return data;
  },
};