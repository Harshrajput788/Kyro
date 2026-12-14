import { redis } from "../../config/redis.js";

import { type RefreshSession, refreshSessionSchema } from "./auth.schema.js";
import { ApiError } from "../../utils/ApiError.js";

const getSessionKey = (sid:string) =>{
    return `auth:session:${sid}`;
}

const getUserSessionsKey = (userId: number) => {
    return `auth:user:sessions:${userId}`;
};

export const getUserSessions = async (
    userId: number
): Promise<string[]> => {
    const key = getUserSessionsKey(userId);
    const now = Math.floor(Date.now() / 1000);

    await redis.zremrangebyscore(key, "-inf", now);

    return await redis.zrange(key, 0, -1);
};

export const revokeAllSessions = async (
    userId: number
) => {
    const userSessionsKey = getUserSessionsKey(userId);

    return await redis.eval(
        `
        local sessions = redis.call("ZRANGE", KEYS[1], 0, -1)
        local deleted = 0

        for _, sid in ipairs(sessions) do
            deleted = deleted + redis.call(
                "DEL", ARGV[1] .. sid
            )
        end

        redis.call("DEL", KEYS[1])

        return deleted
        `,
        1,
        userSessionsKey,
        "auth:session:"
    );
};

export const createSession = async (
    userId: number,
    sid: string,
    jti: string,
    expiresAt: number
) => {
    const now = Math.floor(Date.now() / 1000);
    const ttl = expiresAt - now;

    if (ttl <= 0) {
        throw new ApiError(500, "Invalid session expiration");
    }

    const session: RefreshSession = {
        userId,
        sid,
        jti,
        createdAt: now,
        expiresAt
    };

    const sessionKey = getSessionKey(sid);
    const userSessionsKey = getUserSessionsKey(userId);

    const result = await redis.eval(
        `
        local created = redis.call(
            "SET",
            KEYS[1],
            ARGV[1],
            "EX",
            ARGV[2],
            "NX"
        )

        if not created then
            return 0
        end

        redis.call(
            "ZREMRANGEBYSCORE",
            KEYS[2],
            "-inf",
            ARGV[5]
        )

        redis.call(
            "ZADD",
            KEYS[2],
            ARGV[3],
            ARGV[4]
        )

        return 1
        `,
        2,
        sessionKey,
        userSessionsKey,
        JSON.stringify(session),
        ttl,
        expiresAt,
        sid,
        now
    );

    if (result !== 1) {
        throw new ApiError(500, "Failed to create session");
    }

    return session;
};

export const getSession = async (sid:string):Promise<RefreshSession | null> => {
    const session = await redis.get(getSessionKey(sid));

    if(!session){
        return null;
    }

    return refreshSessionSchema.parse(JSON.parse(session));

}

export const deleteSession = async (sid: string) => {
    const session = await getSession(sid);

    if (!session) {
        return 0;
    }

    return await redis.eval(
        `
        local deleted = redis.call("DEL", KEYS[1])

        redis.call("ZREM", KEYS[2], ARGV[1])

        return deleted
        `,
        2,
        getSessionKey(sid),
        getUserSessionsKey(session.userId),
        sid
    );
};

export const vaildateSession = async (userId:number,sid:string,jti:string):Promise<RefreshSession|null> => {
    const session = await getSession(sid);

    if(!session){
        return null;
    }

    if(session.userId !== userId){
        return null;
    }

    if(session.sid !== sid){
        return null;
    }

    if(session.jti !== jti){
        return null;
    }

    const now = Math.floor(Date.now()/1000);

    if(session.expiresAt <= now){
        return null;
    }

    return session;
}

export const rotateSession = async (
    userId: number,
    sid: string,
    oldJti: string,
    newJti: string,
    expiresAt: number
) => {
    const now = Math.floor(Date.now() / 1000);
    const ttl = expiresAt - now;

    if (ttl <= 0 || oldJti === newJti) {
        throw new ApiError(500, "Invalid session rotation");
    }

    const sessionKey = getSessionKey(sid);
    const userSessionsKey = getUserSessionsKey(userId);

    const result = await redis.eval(
        `
        local raw = redis.call("GET", KEYS[1])

        local userId = tonumber(ARGV[1])
        local sid = ARGV[2]
        local oldJti = ARGV[3]
        local newJti = ARGV[4]
        local expiresAt = tonumber(ARGV[5])
        local now = tonumber(ARGV[6])
        local ttl = tonumber(ARGV[7])

        if not raw then
            redis.call("ZREM", KEYS[2], sid)
            return 0
        end

        local session = cjson.decode(raw)

        if session.userId ~= userId or session.sid ~= sid then
            return -1
        end

        if session.expiresAt <= now then
            redis.call("DEL", KEYS[1])
            redis.call("ZREM", KEYS[2], sid)
            return 0
        end

        if session.jti ~= oldJti then
            redis.call("DEL", KEYS[1])
            redis.call("ZREM", KEYS[2], sid)
            return -2
        end

        session.jti = newJti
        session.expiresAt = expiresAt

        redis.call(
            "SET",
            KEYS[1],
            cjson.encode(session),
            "EX",
            ttl
        )

        redis.call(
            "ZREMRANGEBYSCORE",
            KEYS[2],
            "-inf",
            now
        )

        redis.call("ZADD", KEYS[2], expiresAt, sid)

        return 1
        `,
        2,
        sessionKey,
        userSessionsKey,
        userId,
        sid,
        oldJti,
        newJti,
        expiresAt,
        now,
        ttl
    );

    switch (result) {
        case 1:
            return true;

        case 0:
            throw new ApiError(
                401,
                "Session expired or not found"
            );

        case -1:
            throw new ApiError(401, "Invalid session");

        case -2:
            throw new ApiError(
                401,
                "Refresh token reuse detected. Please log in again"
            );

        default:
            throw new ApiError(500, "Session rotation failed");
    }
};