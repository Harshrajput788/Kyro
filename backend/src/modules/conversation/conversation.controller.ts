import type { Context } from "hono";
import type { AuthEnv } from "../auth/auth.middleware.js";
import { prisma } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";
import { validateRequest } from "../../utils/validateRequest.js";
import { env } from "../../config/env.js";
import { createConversationSchema } from "./conversation.schema.js";

export const createConversation = async (c: Context<AuthEnv>) => {
    const currentUserId = Number(c.get("user").sub);

    console.log(currentUserId);

    const { userId: targetUserId } = await validateRequest(
        c,
        createConversationSchema
    );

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

        await tx.$queryRaw`
    SELECT 1 AS locked
    FROM (
        SELECT pg_advisory_xact_lock(
            ${firstUserId},
            ${secondUserId}
        )
    ) AS lock_result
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
                        joinedAt: true,
                        user: {
                            select: {
                                id: true,
                                name: true,
                                username: true,
                                profile: true
                            }
                        }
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

export const verifyConversationMembership = async (c: Context) => {
    const secret = c.req.header("x-socket-secret");

    if (!secret || secret !== env.SOCKET_INTERNAL_SECRET) {
        throw new ApiError(401, "Unauthorized internal request");
    }

    const conversationId = Number(c.req.query("conversationId"));
    const userId = Number(c.req.query("userId"));

    if (
        !Number.isSafeInteger(conversationId) ||
        conversationId <= 0 ||
        !Number.isSafeInteger(userId) ||
        userId <= 0
    ) {
        throw new ApiError(400, "Invalid conversation or user ID");
    }

    const membership = await prisma.conversationMember.findFirst({
        where: {
            conversationId,
            userId
        },
        select: {
            conversationId: true,
            userId: true
        }
    });

    return c.json({
        success: true,
        authorized: Boolean(membership)
    });
};

export const getConversations = async (c: Context<AuthEnv>) => {
    const currentUserId = Number(c.get("user").sub);

    const page = Math.max(1, Number(c.req.query("page")) || 1);
    const limit = Math.min(
        50,
        Math.max(1, Number(c.req.query("limit")) || 20)
    );

    const skip = (page - 1) * limit;

    const where = {
        members: {
            some: {
                userId: currentUserId
            }
        }
    };

    const [conversations, total] = await Promise.all([
        prisma.conversation.findMany({
            where,
            skip,
            take: limit,

            orderBy: {
                updatedAt: "desc"
            },

            select: {
                id: true,
                createdAt: true,
                updatedAt: true,

                members: {
                    where: {
                        userId: {
                            not: currentUserId
                        }
                    },
                    select: {
                        userId: true,
                        user: {
                            select: {
                                id: true,
                                name: true,
                                username: true,
                                profile: true
                            }
                        }
                    }
                },

                messages: {
                    take: 1,
                    orderBy: {
                        createdAt: "desc"
                    },
                    select: {
                        id: true,
                        senderId: true,
                        content: true,
                        mediaUrl: true,
                        type: true,
                        status: true,
                        createdAt: true
                    }
                }
            }
        }),

        prisma.conversation.count({ where })
    ]);

    return c.json({
        success: true,
        message: "Conversations fetched successfully",
        data: conversations,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
        }
    });
};

export const getConversationMessages = async (c: Context) => {
    const user = c.get("user");
    const userId = Number(user.sub);

    const conversationId = Number(c.req.param("conversationId"));

    const page = Number(c.req.query("page") ?? 1);
    const limit = Number(c.req.query("limit") ?? 30);

    if (!Number.isSafeInteger(conversationId) || conversationId <= 0) {
        throw new ApiError(400, "Invalid conversation ID");
    }

    if (
        !Number.isSafeInteger(page) ||
        page < 1 ||
        !Number.isSafeInteger(limit) ||
        limit < 1 ||
        limit > 50
    ) {
        throw new ApiError(400, "Invalid pagination parameters");
    }

    // Verify conversation membership
    const membership = await prisma.conversationMember.findUnique({
        where: {
            conversationId_userId: {
                conversationId,
                userId,
            },
        },
    });

    if (!membership) {
        throw new ApiError(404, "Conversation not found");
    }

    const skip = (page - 1) * limit;

    // Fetch one additional message to determine whether another page exists
    const messages = await prisma.message.findMany({
        where: {
            conversationId,
        },
        orderBy: {
            createdAt: "desc",
        },
        skip,
        take: limit + 1,
        select: {
            id: true,
            conversationId: true,
            senderId: true,
            content: true,
            mediaUrl: true,
            type: true,
            status: true,
            createdAt: true,
        },
    });

    const hasNextPage = messages.length > limit;

    const paginatedMessages = messages
        .slice(0, limit)
        .reverse();

    return c.json({
        success: true,
        message: "Messages fetched successfully",
        data: paginatedMessages,
        pagination: {
            page,
            limit,
            hasNextPage,
            nextPage: hasNextPage ? page + 1 : null,
        },
    });
};

export const getConversationById = async (c: Context<AuthEnv>) => {
    const currentUserId = Number(c.get("user").sub);
    const conversationId = Number(c.req.param("conversationId"));

    if (!Number.isInteger(conversationId) || conversationId <= 0) {
        throw new ApiError(400, "Invalid conversation ID");
    }

    const conversation = await prisma.conversation.findFirst({
        where: {
            id: conversationId,
            members: {
                some: {
                    userId: currentUserId
                }
            }
        },
        select: {
            id: true,
            createdAt: true,
            updatedAt: true,
            members: {
                select: {
                    userId: true,
                    joinedAt: true,
                    user: {
                        select: {
                            id: true,
                            name: true,
                            username: true,
                            profile: true
                        }
                    }
                }
            }
        }
    });

    if (!conversation) {
        throw new ApiError(404, "Conversation not found");
    }

    return c.json({
        success: true,
        message: "Conversation fetched successfully",
        data: conversation
    });
};

export const createMessageInternal = async (c: Context) => {
    // Verify internal socket server request
    const secret = c.req.header("x-socket-secret");

    if (!secret || secret !== env.SOCKET_INTERNAL_SECRET) {
        throw new ApiError(401, "Unauthorized internal request");
    }

    const body = await c.req.json().catch(() => null);

    if (!body || typeof body !== "object") {
        throw new ApiError(400, "Invalid request body");
    }

    const {
        conversationId,
        senderId,
        content,
        clientMessageId,
    } = body as {
        conversationId?: number;
        senderId?: number;
        content?: string;
        clientMessageId?: string;
    };

    // Validate IDs
    if (
        !Number.isSafeInteger(conversationId) ||
        conversationId! <= 0 ||
        !Number.isSafeInteger(senderId) ||
        senderId! <= 0
    ) {
        throw new ApiError(400, "Invalid conversation or sender ID");
    }

    // Validate client message ID
    if (
        typeof clientMessageId !== "string" ||
        !clientMessageId.trim() ||
        clientMessageId.trim().length > 100
    ) {
        throw new ApiError(400, "Invalid client message ID");
    }

    const normalizedClientMessageId = clientMessageId.trim();

    // Validate message content
    if (typeof content !== "string" || !content.trim()) {
        throw new ApiError(400, "Message content is required");
    }

    const trimmedContent = content.trim();

    if (trimmedContent.length > 5000) {
        throw new ApiError(400, "Message cannot exceed 5000 characters");
    }

    // Verify sender is a conversation member
    const membership = await prisma.conversationMember.findUnique({
        where: {
            conversationId_userId: {
                conversationId: conversationId!,
                userId: senderId!,
            },
        },
    });

    if (!membership) {
        throw new ApiError(
            403,
            "You are not a member of this conversation"
        );
    }

    // Check whether this message was already persisted
    const existingMessage = await prisma.message.findUnique({
        where: {
            clientMessageId: normalizedClientMessageId,
        },
        select: {
            id: true,
            conversationId: true,
            senderId: true,
            clientMessageId: true,
            content: true,
            type: true,
            status: true,
            createdAt: true,
        },
    });

    if (existingMessage) {
        if (
            existingMessage.conversationId !== conversationId ||
            existingMessage.senderId !== senderId
        ) {
            throw new ApiError(
                409,
                "Client message ID already belongs to another message"
            );
        }

        return c.json({
            success: true,
            message: "Message already exists",
            data: existingMessage,
        }, 200);
    }

    try {
        // Save message and update conversation timestamp
        const message = await prisma.$transaction(async (tx) => {
            const newMessage = await tx.message.create({
                data: {
                    conversationId: conversationId!,
                    senderId: senderId!,
                    clientMessageId: normalizedClientMessageId,
                    content: trimmedContent,
                    type: "TEXT",
                },
                select: {
                    id: true,
                    conversationId: true,
                    senderId: true,
                    clientMessageId: true,
                    content: true,
                    type: true,
                    status: true,
                    createdAt: true,
                },
            });

            await tx.conversation.update({
                where: {
                    id: conversationId!,
                },
                data: {
                    updatedAt: new Date(),
                },
            });

            return newMessage;
        });

        return c.json({
            success: true,
            message: "Message saved successfully",
            data: message,
        }, 201);

    } catch (error) {
        // Handle concurrent retries that hit the unique constraint
        const duplicateMessage = await prisma.message.findUnique({
            where: {
                clientMessageId: normalizedClientMessageId,
            },
            select: {
                id: true,
                conversationId: true,
                senderId: true,
                clientMessageId: true,
                content: true,
                type: true,
                status: true,
                createdAt: true,
            },
        });

        if (duplicateMessage) {
            if (
                duplicateMessage.conversationId !== conversationId ||
                duplicateMessage.senderId !== senderId
            ) {
                throw new ApiError(
                    409,
                    "Client message ID already belongs to another message"
                );
            }

            return c.json({
                success: true,
                message: "Message already exists",
                data: duplicateMessage,
            }, 200);
        }

        throw error;
    }
};

export const updateMessageStatusInternal = async (c: Context) => {
    const secret = c.req.header("x-socket-secret");

    if (!secret || secret !== env.SOCKET_INTERNAL_SECRET) {
        throw new ApiError(401, "Unauthorized internal request");
    }

    const body = await c.req.json().catch(() => null);

    if (!body || typeof body !== "object") {
        throw new ApiError(400, "Invalid request body");
    }

    const { conversationId, userId, status } = body as {
        conversationId?: number;
        userId?: number;
        status?: string;
    };

    if (
        !Number.isSafeInteger(conversationId) ||
        conversationId! <= 0 ||
        !Number.isSafeInteger(userId) ||
        userId! <= 0
    ) {
        throw new ApiError(400, "Invalid conversation or user ID");
    }

    if (status !== "DELIVERED" && status !== "READ") {
        throw new ApiError(400, "Invalid message status");
    }

    const membership = await prisma.conversationMember.findUnique({
        where: {
            conversationId_userId: {
                conversationId: conversationId!,
                userId: userId!,
            },
        },
    });

    if (!membership) {
        throw new ApiError(403, "You are not a member of this conversation");
    }

    const result = await prisma.message.updateMany({
        where: {
            conversationId: conversationId!,
            senderId: {
                not: userId!,
            },
            status: status === "DELIVERED"
                ? "SENT"
                : {
                    in: ["SENT", "DELIVERED"],
                },
        },
        data: {
            status,
        },
    });

    return c.json({
        success: true,
        message: `Messages marked as ${status.toLowerCase()}`,
        data: {
            updatedCount: result.count,
        },
    });
};