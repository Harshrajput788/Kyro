import { z } from "zod";

export const chatRequestSchema = z.object({
    messages: z.array(
        z.object({
            role: z.enum(["user", "model"]),

            content: z.string()
                .trim()
                .min(1, "Message cannot be empty")
                .max(4000, "Message cannot exceed 4000 characters"),
        }).strict()
    )
        .min(1, "At least one message is required")
        .max(20, "Maximum 20 messages are allowed")
        .refine(
            (messages) => messages[messages.length - 1]?.role === "user",
            {
                message: "The last message must be from the user",
            }
        ),
}).strict();

export type ChatRequest = z.infer<typeof chatRequestSchema>;