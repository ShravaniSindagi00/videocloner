import { getGeminiModel } from "@/lib/gemini";
import { NextResponse } from "next/server";

export async function POST(req) {
    try {
        const { prompt, systemInstruction } = await req.json();

        if (!prompt) {
            return NextResponse.json(
                { error: "Prompt is required" },
                { status: 400 }
            );
        }

        const model = getGeminiModel("gemini-1.5-flash");

        // Configure for JSON response
        const generationConfig = {
            responseMimeType: "application/json",
        };

        const parts = [{ text: prompt }];

        // Prepare the content
        // Note: systemInstruction is technically a separate config in the getGenerativeModel, 
        // but for simple requests we can prepend it or use the specific systemInstruction prop if we re-init the model.
        // For this boilerplate, we'll assume the prompt contains everything or we prepend systemInstruction.

        let finalPrompt = prompt;
        if (systemInstruction) {
            finalPrompt = `${systemInstruction}\n\n${prompt}`;
        }

        const result = await model.generateContent({
            contents: [{ role: "user", parts: [{ text: finalPrompt }] }],
            generationConfig
        });

        const response = await result.response;
        const text = response.text();

        let data;
        try {
            data = JSON.parse(text);
        } catch (e) {
            data = null;
            // If it fails to parse, we might want to return the raw text or error, 
            // but since we requested JSON, it should be JSON.
        }

        return NextResponse.json({ success: true, data, raw: text });
    } catch (error) {
        console.error("Gemini JSON API Error:", error);
        return NextResponse.json(
            { error: "Failed to generate JSON response", details: error.message },
            { status: 500 }
        );
    }
}
