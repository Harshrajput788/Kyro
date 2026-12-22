import { redis } from "../config/redis.js";
export const invalidateUserCache = async (userId) => {
    await redis.del(`cache:user:${userId}`);
};
//# sourceMappingURL=invalidateUserCache.js.map