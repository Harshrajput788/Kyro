import { z } from "zod";
export const createConversationSchema = z.object({
    userId: z.number().int().positive()
}).strict();
//# sourceMappingURL=conversation.schema.js.map