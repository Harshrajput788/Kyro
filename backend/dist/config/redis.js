import "dotenv/config";
import { Redis } from "ioredis";
export const redis = new Redis(process.env.REDIS_URL || "redis://127.0.0.1:6379", {
    maxRetriesPerRequest: 2,
    connectTimeout: 5000,
    lazyConnect: true,
});
redis.on("connect", () => {
    console.log("Redis connected");
});
redis.on("ready", () => {
    console.log("Redis ready");
});
redis.on("error", (error) => {
    console.error("Redis error:", error.message);
});
redis.on("reconnecting", () => {
    console.warn("Redis reconnecting...");
});
//# sourceMappingURL=redis.js.map