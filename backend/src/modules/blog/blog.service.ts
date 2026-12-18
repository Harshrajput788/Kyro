import {prisma} from "../../config/db.js"
import { ApiError } from "../../utils/ApiError.js"
import { Prisma } from "../../generated/prisma/client.js"

export const validateBlogsRelations = async ( categoryId:number,tagIds:number[] ) =>{
    const [category,tags] = await Promise.all([
        prisma.category.findUnique({
            where:{ id:categoryId },
            select:{id:true}
        }),
        prisma.tag.findMany({
            where:{id:{in:tagIds}},
            select:{id:true}
        })
    ])

    if(!category){
        throw new ApiError(404,"Category not found")
    }

    if(tags.length !== tagIds.length){
        throw new ApiError(400,"One or more tags are invalid")
    }
}

export const publicBlogSelect = {
    id:true,
    title:true,
    slug:true,
    description:true,
    thumbnailUrl:true,
    views:true,
    publishedAt: true,
    createdAt: true,
    updatedAt: true,

    author:{
        select:{
            id:true,
            name:true,
            username:true,
            profile:{
                select:{
                    avatarUrl:true,
                }
            }
        }
    },

    category:{
        select:{
            id:true,
            name:true,
            slug:true
        }
    },

    tags:{
        select:{
            tag:{
                    select:{
                        id:true,
                        name:true,
                        slug:true,
                    }
            }
        }
    }
} satisfies Prisma.BlogSelect;

export const publicBlogWhere = {
    status:"PUBLISHED",
    visibility:"PUBLIC",
    isDeleted:false
} satisfies Prisma.BlogWhereInput;

export const privateBlogSelect = {
    ...publicBlogSelect,
    status: true,
    visibility: true
} satisfies Prisma.BlogSelect;

export const authorBlogSelect = {
    ...privateBlogSelect,
    content: true,
    categoryId: true
} satisfies Prisma.BlogSelect;

export const buildBlogSearchFilter = (
    search?:string
):Prisma.BlogWhereInput =>{
    const keyword = search?.trim();

    if (!keyword) return {};

    return {
        OR: [
            {
                title: {
                    contains: keyword,
                    mode: "insensitive"
                }
            },
            {
                description: {
                    contains: keyword,
                    mode: "insensitive"
                }
            },
            {
                tags: {
                    some: {
                        tag: {
                            name: {
                                contains: keyword,
                                mode: "insensitive"
                            }
                        }
                    }
                }
            }
        ]
    };
}

export const buildCategoryFilter = (
    category?: string
): Prisma.BlogWhereInput => {

    if (!category) return {};

    return {
        category: {
            slug: category
        }
    };
};

export const buildTagFilter = (
    tags?: string[]
): Prisma.BlogWhereInput => {

    if (!tags?.length) return {};

    return {
        tags: {
            some: {
                tag: {
                    slug: {
                        in: tags
                    }
                }
            }
        }
    };
};

type BlogSort = "latest" | "oldest" | "popular";

export const buildBlogSort = (
    sort:BlogSort = "latest",
    isPersonal:boolean = false
):Prisma.BlogOrderByWithRelationInput[] => {
    const dateField = isPersonal ? "updatedAt" : "publishedAt";

    switch (sort) {
        case "oldest" :
            return [
                {[dateField]:"asc"},
                {id:"asc"}
            ]
        case "popular":
            return [
                {views:"desc"},
                {[dateField]:"desc"},
                {id:"desc"}
            ]
        case "latest":
        default:
            return [
                { [dateField]: "desc" },
                { id: "desc" }
            ]
    }
}

export const validateCachedPublicBlogs = async (
    blogIds: number[]
): Promise<boolean> => {
    const ids = [...new Set(blogIds)];

    if (!ids.length) return true;

    const count = await prisma.blog.count({
        where: {
            ...publicBlogWhere,
            id: {
                in: ids
            }
        }
    });

    return count === ids.length;
};