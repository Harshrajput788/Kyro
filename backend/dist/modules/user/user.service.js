import { prisma } from "../../config/db.js";
export const searchUsers = async ({ query, currentUserId, page, limit, }) => {
    const skip = (page - 1) * limit;
    const where = {
        id: { not: currentUserId },
        OR: [
            {
                name: {
                    contains: query,
                    mode: "insensitive",
                },
            },
            {
                username: {
                    contains: query,
                    mode: "insensitive",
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
//# sourceMappingURL=user.service.js.map