import { createMiddleware } from "hono/factory";
import { ApiError } from "../utils/ApiError.js";
import type { AuthEnv } from "../modules/auth/auth.middleware.js";


export const uploadImage = (maxSizeMB:number = 5) => {
    return createMiddleware<AuthEnv>(async (c,next) => { 
        const body = await c.req.parseBody();
        const file  = body["image"];

        if(!(file instanceof File)){
            throw new ApiError(400,"Image is required");
        }

        const allowedTypes = [
            "image/png",
            "image/jpeg",
            "image/webp",
        ]

        if(!allowedTypes.includes(file.type)){
            throw new ApiError(400,"Invalid file type");
        }

        if(file.size >  maxSizeMB *1024*1024){
            throw new ApiError(413,`Image cannot exceed ${maxSizeMB} MB`);
        }

        c.set("file",file);

       await next();
    })
}

