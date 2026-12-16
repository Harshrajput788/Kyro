import {z} from 'zod';

export const updateProfileSchema = z.object({
    bio:z.string().trim().max(500,"Bio cannot excess 500 characters"),
    gender:z.enum(["MALE","FEMALE","OTHER"]).nullable().optional()
}).strict().refine((data)=> Object.keys(data).length > 0,{message:"At least one field must be provided"});

export const usernameSchema = z.object({
    username:z.string().trim().toLowerCase().min(3).max(30).regex(/^[a-z0-9_]+$/, "Invalid username")
})

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;