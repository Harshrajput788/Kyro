import { z } from "zod";

export const updateProfileSchema = z.object({
    bio: z.string()
        .trim()
        .max(500, "Bio cannot exceed 500 characters"),

    gender: z.enum([
        "MALE",
        "FEMALE",
        "OTHER",
        ""
    ])
});

export type UpdateProfileFormData = z.infer<
    typeof updateProfileSchema
>;