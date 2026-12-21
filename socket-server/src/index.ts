import { createServer } from "node:http";
import { Server } from "socket.io";

import { env } from "./config/env.js";
import { redis } from "./config/redis.js";
import { socketAuth } from "./middleware/socketAuth.js";
import { presenceService } from "./services/presence.service.js";

const httpServer = createServer();

const io = new Server(httpServer, {
    cors: {
        origin: env.FRONTEND_URL,
        methods: ["GET", "POST"],
        credentials: true
    }
});

io.use(socketAuth);

io.on("connection", async (socket) => {
    const userId = socket.user!.sub;

    try {
        const isFirstConnection = await presenceService.addSocket(
            userId,
            socket.id
        );

        console.log(`User ${userId} CONNECTED`);

        if (isFirstConnection) {
            console.log(`🟢 User ${userId} is ONLINE`);

            io.emit("user:online", { userId });
        }

        socket.on("disconnect", async (reason) => {
            try {
                const becameOffline = await presenceService.removeSocket(
                    userId,
                    socket.id
                );

                console.log(`User ${userId} DISCONNECTED: ${reason}`);

                if (becameOffline) {
                    console.log(`🔴 User ${userId} is OFFLINE`);

                    io.emit("user:offline", { userId });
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
        console.log(`Socket.IO server running on port ${env.PORT}`);
    });
}

startServer().catch((error) => {
    console.error("Server startup failed:", error);
    process.exit(1);
});
