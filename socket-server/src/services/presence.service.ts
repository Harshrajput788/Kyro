import { redis } from "../config/redis.js";

const PRESENCE_PREFIX = "presence:user:";
const LAST_SEEN_PREFIX = "presence:last-seen:";

export const presenceService = {
    async addSocket(userId: string, socketId: string): Promise<boolean> {
        const key = `${PRESENCE_PREFIX}${userId}`;
        const lastSeenKey = `${LAST_SEEN_PREFIX}${userId}`;

        const result = await redis.eval(
            `
            local count = redis.call("SCARD", KEYS[1])

            redis.call("SADD", KEYS[1], ARGV[1])

            if count == 0 then
                redis.call("DEL", KEYS[2])
                return 1
            end

            return 0
            `,
            2,
            key,
            lastSeenKey,
            socketId
        );

        return Number(result) === 1;
    },

    async removeSocket(userId: string, socketId: string): Promise<boolean> {
        const key = `${PRESENCE_PREFIX}${userId}`;
        const lastSeenKey = `${LAST_SEEN_PREFIX}${userId}`;

        const timestamp = Date.now().toString();

        const result = await redis.eval(
            `
            local removed = redis.call("SREM", KEYS[1], ARGV[1])

            if removed == 0 then
                return 0
            end

            local count = redis.call("SCARD", KEYS[1])

            if count == 0 then
                redis.call("DEL", KEYS[1])
                redis.call("SET", KEYS[2], ARGV[2])
                return 1
            end

            return 0
            `,
            2,
            key,
            lastSeenKey,
            socketId,
            timestamp
        );

        return Number(result) === 1;
    },

    async isOnline(userId: string): Promise<boolean> {
        const count = await redis.scard(
            `${PRESENCE_PREFIX}${userId}`
        );

        return count > 0;
    },

    async getLastSeen(userId: string): Promise<number | null> {
        const timestamp = await redis.get(
            `${LAST_SEEN_PREFIX}${userId}`
        );

        return timestamp ? Number(timestamp) : null;
    },

    async clearAllPresence(): Promise<void> {
        for (const prefix of [PRESENCE_PREFIX, LAST_SEEN_PREFIX]) {
            let cursor = "0";

            do {
                const [nextCursor, keys] = await redis.scan(
                    cursor,
                    "MATCH",
                    `${prefix}*`,
                    "COUNT",
                    100
                );

                if (keys.length > 0) {
                    await redis.del(...keys);
                }

                cursor = nextCursor;
            } while (cursor !== "0");
        }
    }
};