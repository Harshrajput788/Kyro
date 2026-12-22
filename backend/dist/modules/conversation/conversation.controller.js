import { prisma } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";
import { validateRequest } from "../../utils/validateRequest.js";
import { createConversationSchema } from "./conversation.schema.js";
export const createConversation = async (c) => {
    const currentUserId = Number(c.get("user").sub);
    const { userId: targetUserId } = await validateRequest(c, createConversationSchema);
    if (currentUserId === targetUserId) {
        throw new ApiError(400, "You cannot create a conversation with yourself");
    }
    const targetUser = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true }
    });
    if (!targetUser) {
        throw new ApiError(404, "User not found");
    }
    const firstUserId = Math.min(currentUserId, targetUserId);
    const secondUserId = Math.max(currentUserId, targetUserId);
    const result = await prisma.$transaction(async (tx) => {
        // Prevent duplicate direct conversations from concurrent requests.
        await tx.$queryRaw `
            SELECT pg_advisory_xact_lock(
                ${firstUserId},
                ${secondUserId}
            )
        `;
        const existingConversation = await tx.conversation.findFirst({
            where: {
                AND: [
                    {
                        members: {
                            some: { userId: currentUserId }
                        }
                    },
                    {
                        members: {
                            some: { userId: targetUserId }
                        }
                    },
                    {
                        members: {
                            every: {
                                userId: {
                                    in: [currentUserId, targetUserId]
                                }
                            }
                        }
                    }
                ]
            },
            select: {
                id: true,
                createdAt: true,
                updatedAt: true,
                members: {
                    select: {
                        userId: true,
                        joinedAt: true
                    }
                }
            }
        });
        if (existingConversation) {
            return {
                conversation: existingConversation,
                created: false
            };
        }
        const newConversation = await tx.conversation.create({
            data: {
                members: {
                    create: [
                        {
                            user: {
                                connect: { id: currentUserId }
                            }
                        },
                        {
                            user: {
                                connect: { id: targetUserId }
                            }
                        }
                    ]
                }
            },
            select: {
                id: true,
                createdAt: true,
                updatedAt: true,
                members: {
                    select: {
                        userId: true,
                        joinedAt: true
                    }
                }
            }
        });
        return {
            conversation: newConversation,
            created: true
        };
    });
    return c.json({
        success: true,
        message: result.created
            ? "Conversation created successfully"
            : "Conversation already exists",
        data: result.conversation
    }, result.created ? 201 : 200);
};
//# sourceMappingURL=conversation.controller.js.map