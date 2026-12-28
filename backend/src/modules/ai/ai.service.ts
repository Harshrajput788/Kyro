import { GoogleGenAI } from "@google/genai";

import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";

const gemini = new GoogleGenAI({
    apiKey: env.GEMINI_API_KEY,
});

const MODEL = "gemini-3.5-flash-lite";

const MAX_TOTAL_CHARACTERS = 12000;

const SYSTEM_INSTRUCTION = `
You are Kyro AI, an intelligent and helpful assistant.

Your responsibilities:
- Answer general questions.
- Help users write and improve blogs.
- Explain technical concepts.
- Suggest ideas and titles.
- Provide clear, accurate and useful responses.

Guidelines:
- Be conversational and concise.
- Use Markdown when appropriate.
- Never invent facts.
- If you don't know something, say so.
`;

export interface ChatMessage {
    role: "user" | "model";
    content: string;
}

const getErrorStatus = (error: unknown): number | undefined => {
    if (!error || typeof error !== "object") {
        return undefined;
    }

    const apiError = error as {
        status?: number | string;
        statusCode?: number;
        code?: number | string;
    };

    const status = Number(
        apiError.status ?? apiError.statusCode ?? apiError.code
    );

    return Number.isFinite(status) ? status : undefined;
};

export const generateChatResponse = async (
    messages: ChatMessage[]
): Promise<string> => {
    const totalCharacters = messages.reduce(
        (total, message) => total + message.content.length,
        0
    );

    if (totalCharacters > MAX_TOTAL_CHARACTERS) {
        throw new ApiError(
            400,
            "Conversation is too long. Please start a new conversation."
        );
    }

    try {
        const response = await gemini.models.generateContent({
            model: MODEL,

            contents: messages.map((message) => ({
                role: message.role,
                parts: [{ text: message.content }],
            })),

            config: {
                systemInstruction: SYSTEM_INSTRUCTION,
                temperature: 0.7,
            },
        });

        const generatedText = response.text?.trim();

        if (!generatedText) {
            throw new ApiError(
                502,
                "AI returned an empty response"
            );
        }

        return generatedText;

    } catch (error) {
        if (error instanceof ApiError) {
            throw error;
        }

        console.error("Gemini API Error:", error);

        const status = getErrorStatus(error);

        if (status === 429) {
            throw new ApiError(
                429,
                "AI usage limit reached. Please try again later."
            );
        }

        if (status === 503 || status === 500) {
            throw new ApiError(
                503,
                "AI service is temporarily unavailable. Please try again."
            );
        }

        throw new ApiError(
            502,
            "Failed to generate AI response"
        );
    }
};