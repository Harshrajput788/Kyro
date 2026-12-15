import { createHmac } from "node:crypto";
import { env } from "../config/env.js";

export const hashVerificationCode = (userId:string,code:string):string =>{
    return createHmac("sha256",env.EMAIL_VERIFICATION_SECRET,).update(`${userId}:${code}`).digest("hex");
}