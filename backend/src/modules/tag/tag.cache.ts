import { redis } from "../../config/redis.js";
import { randomUUID } from "node:crypto";

const TAG_CACHE_VERSION_KEY = "cache:tag:version";

export const getTagCacheVersion = async (): Promise<string | null> => {
    try {
        let version = await redis.get(TAG_CACHE_VERSION_KEY);

        if (!version) {
            await redis.set(
                TAG_CACHE_VERSION_KEY,
                randomUUID(),
                "NX"
            );

            version = await redis.get(TAG_CACHE_VERSION_KEY);
        }

        return version;

    } catch (error) {
        console.error("Tag cache version error:", error);
        return null;
    }
};

export const invalidateTagCache = async () => {
    try {
        await redis.set(TAG_CACHE_VERSION_KEY, randomUUID());
    } catch (error) {
        console.error("Tag cache invalidation failed:", error);
    }
};

export const getTagCacheKey = (
    version: string,
    search: string,
    page: number,
    limit: number
) => {
    return `cache:tag:list:${version}:${encodeURIComponent(search.toLowerCase())}:${page}:${limit}`;
};