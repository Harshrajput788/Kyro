import { Hono } from "hono";
import { prisma } from "../../config/db.js";
import { redis } from "../../config/redis.js";
const health = new Hono();
health.get("/", (c) => {
    return c.json({
        success: true,
        service: "Kyro API",
        status: "healthy",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
    });
});
health.get("/ready", async (c) => {
    const [database, cache] = await Promise.allSettled([
        prisma.$queryRaw `SELECT 1`,
        redis.ping(),
    ]);
    const databaseHealthy = database.status === "fulfilled";
    const redisHealthy = cache.status === "fulfilled" &&
        cache.value === "PONG";
    const isHealthy = databaseHealthy && redisHealthy;
    return c.json({
        success: isHealthy,
        status: isHealthy
            ? "healthy"
            : "unhealthy",
        services: {
            postgresql: databaseHealthy
                ? "connected"
                : "disconnected",
            redis: redisHealthy
                ? "connected"
                : "disconnected",
        },
        timestamp: new Date().toISOString(),
    }, isHealthy ? 200 : 503);
});
export default health;
//# sourceMappingURL=health.routes.js.map