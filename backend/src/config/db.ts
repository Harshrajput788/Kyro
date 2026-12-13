import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { env } from "./env.js";

const adapter = new PrismaPg({
    connectionString: env.DATABASE_URL,
    max: 10,
    min: 1,
    idleTimeoutMillis: 60_000,
    connectionTimeoutMillis: 10_000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10_000
});

export const prisma = new PrismaClient({
    adapter,
    log: ["warn", "error"]
});

export const connectDatabase = async () => {
    const start = performance.now();

    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;

    console.log(
        `PostgreSQL connected in ${
            (performance.now() - start).toFixed(2)
        } ms`
    );
};

export const disconnectDatabase = async () => {
    await prisma.$disconnect();
};