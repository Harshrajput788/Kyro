import { validateRequest } from "../../utils/validateRequest.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { chatRequestSchema } from "./ai.schema.js";
import { generateChatResponse } from "./ai.service.js";
export const chatWithAI = async (c) => {
    const data = await validateRequest(c, chatRequestSchema);
    const response = await generateChatResponse(data.messages);
    return c.json(new ApiResponse("AI response generated successfully", {
        message: response,
    }), 200);
};
//# sourceMappingURL=ai.controller.js.map