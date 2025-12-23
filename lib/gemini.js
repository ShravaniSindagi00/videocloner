import { GoogleGenerativeAI } from "@google/generative-ai";

export const getGeminiModel = (modelName = "gemini-flash-latest") => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("Missing GEMINI_API_KEY environment variable");
    }
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    return genAI.getGenerativeModel({ model: modelName });
};
