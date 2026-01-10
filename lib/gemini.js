import { GoogleGenerativeAI } from "@google/generative-ai";

export const getGeminiModel = (modelName = "gemini-2.5-flash") => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("Missing GEMINI_API_KEY environment variable");
    }
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    return genAI.getGenerativeModel({ model: modelName });
};


