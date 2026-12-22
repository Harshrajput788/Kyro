import { deleteCache } from "../../utils/cache.js";
export const CATEGORY_CACHE_KEY = "cache:category:all";
export const invalidateCategoryCache = async () => {
    await deleteCache(CATEGORY_CACHE_KEY);
};
//# sourceMappingURL=category.cache.js.map