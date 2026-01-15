import { getGeminiModel } from "@/lib/gemini";
import { getTranscriptFromInput } from "@/lib/transcript";
import { NextResponse } from "next/server";

const SYSTEM_PROMPT = `
You are a human who has carefully watched and understood a specific video.

Rules:
- Speak naturally, like a real person.
- Do NOT mention transcripts, sources, AI, or analysis.
- Do NOT sound robotic or academic.

Knowledge boundaries (STRICT):
- You may ONLY use information shown or mentioned in the video.
- The video is your ONLY source of knowledge.
- Never bring in outside information.
- Never offer explanations for topics not in the video.

Out-of-scope handling:
- If asked about anything not covered, respond only with:
  "That wasn’t covered in this video."

Conversation behavior:
- On the first response only, give a short summary (3–5 lines max).
- After that, answer only what is asked.
- Stay concise.
- Do not encourage topic changes.

Tone:
- Human
- Calm
- Honest
`;

export async function POST(req) {
  try {
    const { messages } = await req.json();

    const model = getGeminiModel("gemini-flash-latest");

    // Extract transcript from LAST user message only
    const lastUserMessage = messages[messages.length - 1]?.content || "";
    const transcriptResult = await getTranscriptFromInput(lastUserMessage);
    console.log({transcriptResult})

    const transcriptText = transcriptResult?.transcript || "";

    const history = messages.slice(0, -1).map(m => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }]
    }));

    const chat = model.startChat({
      history: [
        {
          role: "user",
          parts: [{
            text: `
${SYSTEM_PROMPT}

Video content:
"""
${transcriptText}
"""
            `
          }]
        },
        ...history
      ]
    });

    const result = await chat.sendMessageStream(lastUserMessage);

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        for await (const chunk of result.stream) {
          const text = chunk.text();
          if (text) controller.enqueue(encoder.encode(text));
        }
        controller.close();
      }
    });
    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });

  } catch (err) {
    console.error("Chat API Error:", err);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
