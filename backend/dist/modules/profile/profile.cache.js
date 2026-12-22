import { deleteCache } from "../../utils/cache.js";
export const PROFILE_CACHE_KEYS = {
    PRIVATE: (userId) => `cache:profile:private:${userId}`,
    PUBLIC: (username) => `cache:profile:public:${username}`
};
export const invalidateProfileCache = async (userId, username) => {
    await deleteCache(PROFILE_CACHE_KEYS.PRIVATE(userId), PROFILE_CACHE_KEYS.PUBLIC(username));
};
//# sourceMappingURL=profile.cache.js.map