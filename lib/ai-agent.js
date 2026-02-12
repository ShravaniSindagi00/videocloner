import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatOpenAI } from "@langchain/openai";

/**
 * AIAgent
 * Unified LangChain wrapper for Gemini & OpenAI
 */
export const AIAgent = {
    /**
     * Single-step generation
     */
    async generate({
        systemPrompt,
        userPrompt,
        provider = "gemini",
        modelName = "gemini-2.5-flash",
        temperature = 0.7,
    }) {
        try {
            const model = this._initModel(provider, modelName, temperature);

            const messages = [
                ["system", systemPrompt],
                ["human", userPrompt],
            ];

            const response = await model.invoke(messages);
            return response.content;
        } catch (err) {
            console.error("AIAgent.generate error:", err);
            throw err;
        }
    },

    /**
     * Structured output (Zod schema)
     */
    async generateStructured({
        systemPrompt,
        userPrompt,
        schema,
        provider = "gemini",
        modelName,
    }) {
        try {
            const model = this._initModel(provider, modelName, 0);
            const structuredModel = model.withStructuredOutput(schema);

            const messages = [
                ["system", systemPrompt],
                ["human", userPrompt],
            ];

            return await structuredModel.invoke(messages);
        } catch (err) {
            console.error("AIAgent.generateStructured error:", err);
            throw err;
        }
    },

    /**
     * ✅ WORKING multi-step reasoning
     * Sequential, explicit, no RunnableSequence misuse
     */
    async performMultiStepReasoning({
        userPrompt,
        steps,
        modelName = "gemini-2.5-flash",
        temperature = 0.7,
    }) {
        try {
            if (!Array.isArray(steps) || steps.length === 0) {
                throw new Error("performMultiStepReasoning: steps array required");
            }

            const model = this._initModel("gemini", modelName, temperature);

            let currentOutput = userPrompt;

            for (const step of steps) {
                const systemPrompt =
                    step.systemPrompt || "You are a helpful assistant.";

                const messages = [
                    ["system", systemPrompt],
                    ["human", currentOutput],
                ];

                const response = await model.invoke(messages);
                currentOutput = response.content;
            }

            return currentOutput;
        } catch (err) {
            console.error("AIAgent.performMultiStepReasoning error:", err);
            throw err;
        }
    },

    /**
     * Internal model initializer
     */
    _initModel(provider, modelName, temperature) {
        if (provider === "gemini") {
            if (!process.env.GEMINI_API_KEY) {
                throw new Error("Missing GEMINI_API_KEY");
            }

            return new ChatGoogleGenerativeAI({
                model: modelName || "gemini-2.5-flash",
                apiKey: process.env.GEMINI_API_KEY,
                temperature,
            });
        }

        if (provider === "openai") {
            if (!process.env.OPENAI_API_KEY) {
                throw new Error("Missing OPENAI_API_KEY");
            }

            return new ChatOpenAI({
                model: modelName || "gpt-4o-mini",
                temperature,
            });
        }

        throw new Error(`Unsupported provider: ${provider}`);
    },
};