import { Redis } from "ioredis";
import { env } from "./env.js";

export const redis = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 2,
    connectTimeout: 10000,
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