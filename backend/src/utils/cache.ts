import { redis } from "../config/redis.js";

export const getCache = async <T>(
    key: string
): Promise<T | null> => {
    try {
        const cached = await redis.get(key);

        return cached ? JSON.parse(cached) as T : null;
    } catch (error) {
        console.error("Cache read failed:", error);
        return null;
    }
};

export const setCache = async <T>(
    key: string,
    data: T,
    ttl: number = 300
): Promise<void> => {
    try {
        await redis.set(
            key,
            JSON.stringify(data),
            "EX",
            ttl
        );
    } catch (error) {
        console.error("Cache write failed:", error);
    }
};

export const deleteCache = async (
    ...keys: string[]
): Promise<void> => {
    if (keys.length === 0) return;

    try {
        await redis.del(...keys);
    } catch (error) {
        console.error("Cache invalidation failed:", error);
    }
};