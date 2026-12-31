import { z } from "zod";
export const createCallSchema = z.object({
    socketCallId: z.string().uuid(),
    callerId: z.number().int().positive(),
    receiverId: z.number().int().positive(),
    type: z.enum(["AUDIO", "VIDEO"]),
}).strict().refine((data) => data.callerId !== data.receiverId, {
    message: "Caller and receiver cannot be the same user",
});
export const updateCallStatusSchema = z.object({
    status: z.enum([
        "ONGOING",
        "COMPLETED",
        "REJECTED",
        "MISSED",
        "FAILED",
        "CANCELLED",
    ]),
}).strict();
//# sourceMappingURL=call.schema.js.map