import { redis } from "../config/redis.js";

export const invalidateUserCache = async (userId: number) => {
    await redis.del(`cache:user:${userId}`);
};