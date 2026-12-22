import { z } from "zod";

export const createConversationSchema = z.object({
    userId: z.number().int().positive()
}).strict();

export type CreateConversationInput = z.infer<
    typeof createConversationSchema
>;