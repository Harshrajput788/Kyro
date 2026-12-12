import "dotenv/config"
import { Redis } from "ioredis";

export const redis = new Redis(
  process.env.REDIS_URL || "redis://127.0.0.1:6379",
  {
    maxRetriesPerRequest: 2,
    connectTimeout: 5000,
    lazyConnect: true,
  }
);

redis.on("ready",() =>{
    console.log("Redis connected successfully");
})

redis.on("error", (error:Error) => {
  console.error("Redis error:", error.message);
});