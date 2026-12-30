import type { Context } from "hono";
import type { AuthEnv } from "../auth/auth.middleware.js";

import { prisma } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";
import { validateRequest } from "../../utils/validateRequest.js";

import {
    createCallSchema,
    updateCallStatusSchema,
} from "./call.schema.js";

export const createCallInternal = async (c: Context) => {
    const data = await validateRequest(c, createCallSchema);

    const existingCall = await prisma.call.findUnique({
        where: {
            socketCallId: data.socketCallId,
        },
    });

    if (existingCall) {
        if (
            existingCall.callerId !== data.callerId ||
            existingCall.receiverId !== data.receiverId ||
            existingCall.type !== data.type
        ) {
            throw new ApiError(
                409,
                "Call ID already belongs to another call"
            );
        }

        return c.json({
            success: true,
            message: "Call already exists",
            data: existingCall,
        });
    }

    const call = await prisma.call.create({
        data: {
            socketCallId: data.socketCallId,
            callerId: data.callerId,
            receiverId: data.receiverId,
            type: data.type,
            status: "RINGING",
        },
    });

    return c.json({
        success: true,
        message: "Call record created successfully",
        data: call,
    }, 201);
};

export const updateCallStatusInternal = async (c: Context) => {
    const socketCallId = c.req.param("socketCallId");

    if (!socketCallId || socketCallId.length > 100) {
        throw new ApiError(400, "Invalid call ID");
    }

    const { status } = await validateRequest(
        c,
        updateCallStatusSchema
    );

    const existingCall = await prisma.call.findUnique({
        where: { socketCallId },
    });

    if (!existingCall) {
        throw new ApiError(404, "Call not found");
    }


    if (status === "ONGOING") {
        if (existingCall.status === "ONGOING") {
            return c.json({
                success: true,
                message: "Call is already ongoing",
                data: existingCall,
            });
        }

        if (existingCall.status !== "RINGING") {
            throw new ApiError(
                409,
                "Call cannot be accepted in its current state"
            );
        }

        const result = await prisma.call.updateMany({
            where: {
                socketCallId,
                status: "RINGING",
            },
            data: {
                status: "ONGOING",
                startedAt: new Date(),
            },
        });

        if (result.count === 0) {
            throw new ApiError(
                409,
                "Call status changed before acceptance"
            );
        }
    } else {
        
        if (
            ["COMPLETED", "REJECTED", "MISSED", "FAILED", "CANCELLED"]
                .includes(existingCall.status)
        ) {
            return c.json({
                success: true,
                message: "Call has already ended",
                data: existingCall,
            });
        }

        const endedAt = new Date();

        const duration = existingCall.startedAt
            ? Math.max(
                0,
                Math.floor(
                    (endedAt.getTime() -
                        existingCall.startedAt.getTime()) / 1000
                )
            )
            : 0;

        const result = await prisma.call.updateMany({
            where: {
                socketCallId,
                status: existingCall.status,
            },
            data: {
                status,
                endedAt,
                duration,
            },
        });

        if (result.count === 0) {
            throw new ApiError(
                409,
                "Call status changed before termination"
            );
        }
    }

    const updatedCall = await prisma.call.findUnique({
        where: { socketCallId },
    });

    return c.json({
        success: true,
        message: "Call status updated successfully",
        data: updatedCall,
    });
};


export const getCallHistory = async (c: Context<AuthEnv>) => {
    const currentUserId = Number(c.get("user").sub);

    const page = Number(c.req.query("page") ?? 1);
    const limit = Number(c.req.query("limit") ?? 20);

    if (
        !Number.isSafeInteger(page) ||
        page < 1 ||
        !Number.isSafeInteger(limit) ||
        limit < 1 ||
        limit > 50
    ) {
        throw new ApiError(400, "Invalid pagination parameters");
    }

    const skip = (page - 1) * limit;

    const where = {
        OR: [
            { callerId: currentUserId },
            { receiverId: currentUserId },
        ],
    };

    const [calls, total] = await Promise.all([
        prisma.call.findMany({
            where,
            skip,
            take: limit,
            orderBy: {
                createdAt: "desc",
            },
            select: {
                id: true,
                socketCallId: true,
                callerId: true,
                receiverId: true,
                type: true,
                status: true,
                startedAt: true,
                endedAt: true,
                duration: true,
                createdAt: true,

                caller: {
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
                },

                receiver: {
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
                },
            },
        }),

        prisma.call.count({ where }),
    ]);

    return c.json({
        success: true,
        message: "Call history fetched successfully",
        data: calls,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    });
};