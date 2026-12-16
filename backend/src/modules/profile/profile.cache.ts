import { deleteCache } from "../../utils/cache.js";

export const PROFILE_CACHE_KEYS = {
    PRIVATE: (userId: number) =>
        `cache:profile:private:${userId}`,

    PUBLIC: (username: string) =>
        `cache:profile:public:${username}`
};

export const invalidateProfileCache = async (
    userId: number,
    username: string
): Promise<void> => {
    await deleteCache(
        PROFILE_CACHE_KEYS.PRIVATE(userId),
        PROFILE_CACHE_KEYS.PUBLIC(username)
    );
};