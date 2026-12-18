import { redis } from "../../config/redis.js"
import { createHash } from "node:crypto"

const VIEW_TTL = 60*60*24;

export const getBlogViewKey = (blogId:number,visitorId:string):string =>{
    const identifier = createHash("sha256").update(visitorId).digest("hex");
    
    return `blog:view:${blogId}:${identifier}`;
}

export const reserveBlogView = async (key:string):Promise<boolean> =>{
    const result = await redis.set(key,"1","EX",VIEW_TTL);

    return result === "OK";
}