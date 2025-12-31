import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

export async function POST(req) {
    try {
        const body = await req.json();
        const { imageUrl, prompt } = body;

        if (!imageUrl || !prompt) {
            return NextResponse.json(
                { error: "Image URL and Prompt are required" },
                { status: 400 }
            );
        }

        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

        // Use Gemini 2.5 Flash as per official documentation
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        // Fetch the image
        const imageResp = await fetch(imageUrl);
        if (!imageResp.ok) {
            throw new Error(`Failed to fetch image: ${imageResp.statusText}`);
        }
        const imageBuffer = await imageResp.arrayBuffer();

        // Convert to base64 for the API
        const base64Image = Buffer.from(imageBuffer).toString('base64');
        const mimeType = imageResp.headers.get('content-type') || 'image/jpeg';

        const result = await model.generateContent([
            prompt,
            {
                inlineData: {
                    data: base64Image,
                    mimeType: mimeType
                }
            }
        ]);

        const response = await result.response;
        const text = response.text();

        return NextResponse.json({ success: true, data: text });
    } catch (error) {
        console.error("Gemini Vision Error:", error);
        return NextResponse.json(
            { error: "Failed to analyze image", details: error.message },
            { status: 500 }
        );
    }
}
