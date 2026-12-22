import { redis } from "../config/redis.js";
export const getCache = async (key) => {
    try {
        const cached = await redis.get(key);
        return cached ? JSON.parse(cached) : null;
    }
    catch (error) {
        console.error("Cache read failed:", error);
        return null;
    }
};
export const setCache = async (key, data, ttl = 300) => {
    try {
        await redis.set(key, JSON.stringify(data), "EX", ttl);
    }
    catch (error) {
        console.error("Cache write failed:", error);
    }
};
export const deleteCache = async (...keys) => {
    if (keys.length === 0)
        return;
    try {
        await redis.del(...keys);
    }
    catch (error) {
        console.error("Cache invalidation failed:", error);
    }
};
//# sourceMappingURL=cache.js.map