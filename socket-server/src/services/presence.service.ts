import { redis } from "../config/redis.js";

const PRESENCE_PREFIX = "presence:user:";

export const presenceService = {
    async addSocket(userId: string, socketId: string): Promise<boolean> {
        const key = `${PRESENCE_PREFIX}${userId}`;

        const result = await redis.eval(
            `
            local count = redis.call("SCARD", KEYS[1])
            redis.call("SADD", KEYS[1], ARGV[1])

            if count == 0 then
                return 1
            end

            return 0
            `,
            1,
            key,
            socketId
        );

        return Number(result) === 1;
    },

    async removeSocket(userId: string, socketId: string): Promise<boolean> {
        const key = `${PRESENCE_PREFIX}${userId}`;

        const result = await redis.eval(
            `
            local removed = redis.call("SREM", KEYS[1], ARGV[1])

            if removed == 0 then
                return 0
            end

            local count = redis.call("SCARD", KEYS[1])

            if count == 0 then
                redis.call("DEL", KEYS[1])
                return 1
            end

            return 0
            `,
            1,
            key,
            socketId
        );

        return Number(result) === 1;
    },

    async clearAllPresence(): Promise<void> {
        let cursor = "0";

        do {
            const [nextCursor, keys] = await redis.scan(
                cursor,
                "MATCH",
                `${PRESENCE_PREFIX}*`,
                "COUNT",
                100
            );

            if (keys.length > 0) {
                await redis.del(...keys);
            }

            cursor = nextCursor;
        } while (cursor !== "0");
    }
};
