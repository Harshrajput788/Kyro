import { prisma } from "../../config/db.js";

interface SearchUsersParams {
    query: string;
    currentUserId: number;
    page: number;
    limit: number;
}

export const searchUsers = async ({
    query,
    currentUserId,
    page,
    limit,
}: SearchUsersParams) => {
    const skip = (page - 1) * limit;

    const where = {
        id: { not: currentUserId },
        OR: [
            {
                name: {
                    contains: query,
                    mode: "insensitive" as const,
                },
            },
            {
                username: {
                    contains: query,
                    mode: "insensitive" as const,
                },
            },
        ],
    };

    const [users, total] = await Promise.all([
        prisma.user.findMany({
            where,
            select: {
                id: true,
                name: true,
                username: true,
                profile: {
                    select: {
                        avatarUrl: true,
                    },
                },
            },
            orderBy: {
                username: "asc",
            },
            skip,
            take: limit,
        }),

        prisma.user.count({ where }),
    ]);

    return {
        users: users.map((user) => ({
            id: user.id,
            name: user.name,
            username: user.username,
            avatarUrl: user.profile?.avatarUrl ?? null,
        })),
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasNextPage: page * limit < total,
            hasPreviousPage: page > 1,
        },
    };
};