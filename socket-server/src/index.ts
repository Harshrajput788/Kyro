import { createServer } from "node:http";
import { Server } from "socket.io";

import { env } from "./config/env.js";
import { redis } from "./config/redis.js";

import { socketAuth } from "./middleware/socketAuth.js";

import {
    verifyConversationMembership,
    saveMessage,
    updateMessageStatus,
} from "./services/conversation.service.js";

import { presenceService } from "./services/presence.service.js";

import {
    registerCallHandlers,
    handleUserDisconnect,
} from "./handlers/call.handler.js";

const httpServer = createServer((req, res) => {
    if (req.method === "GET" && req.url === "/health") {
        res.writeHead(200, {
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
        });

        res.end(JSON.stringify({
            success: true,
            service: "socket-server",
        }));

        return;
    }

    res.writeHead(404, {
        "Content-Type": "application/json",
    });

    res.end(JSON.stringify({
        success: false,
        message: "Not found",
    }));
});

const io = new Server(httpServer, {
    cors: {
        origin: env.FRONTEND_URL,
        methods: ["GET", "POST"],
        credentials: true,
    },
});

io.use(socketAuth);

io.on("connection", async (socket) => {
    const userId = socket.user!.sub;

    try {
        // Join private user room
        await socket.join(`user:${userId}`);

        // Register WebRTC call handlers
        registerCallHandlers(io, socket, userId);

        const isFirstConnection = await presenceService.addSocket(
            userId,
            socket.id
        );

        console.log(`User ${userId} CONNECTED`);

        if (isFirstConnection) {
            console.log(`User ${userId} is ONLINE`);

            io.emit("user:online", {
                userId,
                isOnline: true,
            });
        }

        // Get initial presence snapshot
        socket.on(
            "presence:get",
            async (data: {
                conversationId: number;
                targetUserId: number;
            }) => {
                try {
                    const { conversationId, targetUserId } = data ?? {};

                    if (
                        !Number.isSafeInteger(conversationId) ||
                        conversationId <= 0 ||
                        !Number.isSafeInteger(targetUserId) ||
                        targetUserId <= 0
                    ) {
                        return;
                    }

                    const [requesterIsMember, targetIsMember] =
                        await Promise.all([
                            verifyConversationMembership(
                                userId,
                                conversationId
                            ),
                            verifyConversationMembership(
                                String(targetUserId),
                                conversationId
                            ),
                        ]);

                    if (!requesterIsMember || !targetIsMember) {
                        socket.emit("presence:error", {
                            message: "Unauthorized presence request",
                        });
                        return;
                    }

                    const targetId = String(targetUserId);

                    const isOnline =
                        await presenceService.isOnline(targetId);

                    const lastSeen = isOnline
                        ? null
                        : await presenceService.getLastSeen(targetId);

                    socket.emit("presence:snapshot", {
                        userId: targetUserId,
                        isOnline,
                        lastSeen,
                    });
                } catch (error) {
                    console.error(
                        "[PRESENCE] Failed to fetch status:",
                        error
                    );

                    socket.emit("presence:error", {
                        message: "Unable to fetch presence status",
                    });
                }
            }
        );

        // Join conversation room
        socket.on(
            "conversation:join",
            async (data: { conversationId: number }) => {
                try {
                    const conversationId = data?.conversationId;

                    if (
                        !Number.isSafeInteger(conversationId) ||
                        conversationId <= 0
                    ) {
                        socket.emit("conversation:error", {
                            message: "Invalid conversation ID",
                        });
                        return;
                    }

                    const isMember = await verifyConversationMembership(
                        userId,
                        conversationId
                    );

                    if (!isMember) {
                        socket.emit("conversation:error", {
                            message:
                                "You are not a member of this conversation",
                        });
                        return;
                    }

                    await socket.join(`conversation:${conversationId}`);

                    const result = await updateMessageStatus(
                        conversationId,
                        userId,
                        "DELIVERED"
                    );

                    if (result.updatedCount > 0) {
                        io.to(`conversation:${conversationId}`).emit(
                            "message:status",
                            {
                                conversationId,
                                userId,
                                status: "DELIVERED",
                                updatedCount: result.updatedCount,
                            }
                        );
                    }

                    socket.emit("conversation:joined", {
                        conversationId,
                    });

                    console.log(
                        `User ${userId} joined conversation ${conversationId}`
                    );
                } catch (error) {
                    console.error("Conversation room join error:", error);

                    socket.emit("conversation:error", {
                        message: "Unable to join conversation",
                    });
                }
            }
        );

        // Leave conversation room
        socket.on(
            "conversation:leave",
            (data: { conversationId: number }) => {
                const conversationId = data?.conversationId;

                if (
                    !Number.isSafeInteger(conversationId) ||
                    conversationId <= 0
                ) {
                    return;
                }

                socket.leave(`conversation:${conversationId}`);

                console.log(
                    `User ${userId} left conversation ${conversationId}`
                );
            }
        );

        // Mark messages as read
        socket.on("conversation:read", async (data) => {
            console.log("[SOCKET] Read event received:", {
                conversationId: data?.conversationId,
                userId,
            });

            if (
                !Number.isSafeInteger(data?.conversationId) ||
                data.conversationId <= 0
            ) {
                console.error("[SOCKET] Invalid conversation ID");
                return;
            }

            try {
                const result = await updateMessageStatus(
                    data.conversationId,
                    userId,
                    "READ"
                );

                console.log("[SOCKET] Read status update result:", result);

                if (result.updatedCount > 0) {
                    io.to(`conversation:${data.conversationId}`).emit(
                        "message:status",
                        {
                            conversationId: data.conversationId,
                            userId,
                            status: "READ",
                            updatedCount: result.updatedCount,
                        }
                    );
                }
            } catch (error) {
                console.error(
                    "[SOCKET] Message read status error:",
                    error
                );
            }
        });

        // Send real-time message
        socket.on(
            "message:send",
            async (data: {
                conversationId: number;
                content: string;
                clientMessageId: string;
            }) => {
                const clientMessageId = data?.clientMessageId;

                try {
                    if (
                        !data ||
                        !Number.isSafeInteger(data.conversationId) ||
                        data.conversationId <= 0 ||
                        typeof data.content !== "string" ||
                        !data.content.trim() ||
                        data.content.trim().length > 5000 ||
                        typeof clientMessageId !== "string" ||
                        !clientMessageId.trim() ||
                        clientMessageId.length > 100
                    ) {
                        socket.emit("message:error", {
                            clientMessageId,
                            message: "Invalid message data",
                        });
                        return;
                    }

                    const { conversationId, content } = data;

                    const message = await saveMessage(
                        conversationId,
                        userId,
                        content.trim(),
                        clientMessageId.trim()
                    );

                    io.to(`conversation:${conversationId}`).emit(
                        "message:new",
                        message
                    );

                    console.log(
                        `Message ${message.id} sent by user ${userId} in conversation ${conversationId} (client ID: ${clientMessageId})`
                    );
                } catch (error) {
                    console.error("Message sending error:", error);

                    socket.emit("message:error", {
                        clientMessageId,
                        message: "Unable to send message",
                    });
                }
            }
        );

        // Handle disconnection and offline presence
        socket.on("disconnect", async (reason) => {
            try {
                const becameOffline =
                    await presenceService.removeSocket(
                        userId,
                        socket.id
                    );

                console.log(
                    `User ${userId} DISCONNECTED: ${reason}`
                );

                if (becameOffline) {
                    // End active calls only after the user's last socket disconnects
                    handleUserDisconnect(io, userId);

                    const lastSeen =
                        await presenceService.getLastSeen(userId);

                    console.log(`User ${userId} is OFFLINE`);

                    io.emit("user:offline", {
                        userId,
                        isOnline: false,
                        lastSeen,
                    });
                } else {
                    console.log(
                        `User ${userId} is still ONLINE (another session exists)`
                    );
                }
            } catch (error) {
                console.error("Presence disconnect error:", error);
            }
        });
    } catch (error) {
        console.error("Presence connection error:", error);

        socket.disconnect(true);
    }
});

async function startServer() {
    await redis.ping();

    await presenceService.clearAllPresence();

    httpServer.listen(env.PORT, () => {
        console.log(
            `Socket.IO server running on port ${env.PORT}`
        );
    });
}

startServer().catch((error) => {
    console.error("Server startup failed:", error);
    process.exit(1);
});


let isShuttingDown = false;

async function shutdown(signal: NodeJS.Signals) {
    if (isShuttingDown) return;
    isShuttingDown = true;

    console.log(`${signal} received. Shutting down Socket.IO server...`);

    const forceShutdownTimer = setTimeout(() => {
        console.error("Graceful shutdown timed out. Forcing process exit.");
        process.exit(1);
    }, 10000);

    forceShutdownTimer.unref();

    try {
        await new Promise<void>((resolve, reject) => {
            io.close((error?: Error) => {
                if (error) {
                    reject(error);
                    return;
                }

                resolve();
            });
        });

        if (redis.status !== "end") {
            await redis.quit();
        }

        clearTimeout(forceShutdownTimer);
        console.log("Socket.IO server shut down cleanly.");
        process.exit(0);
    } catch (error) {
        clearTimeout(forceShutdownTimer);
        console.error("Error during graceful shutdown:", error);
        process.exit(1);
    }
}

process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
});

process.on("SIGINT", () => {
    void shutdown("SIGINT");
});
