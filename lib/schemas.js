import { z } from 'zod';

export const HookAnalysisSchema = z.object({
    type: z.string(),
    text: z.string(),
    score: z.number().min(0).max(10),
    strengths: z.array(z.string()),
});

export const StructureAnalysisSchema = z.object({
    type: z.string(),
    description: z.string(),
    bestFor: z.string(),
    justification: z.string(),
    hasCTA: z.boolean(),
    score: z.number().min(0).max(10),
});

export const StyleAnalysisSchema = z.object({
    tone: z.string(),
    energy: z.string(),
    vocabularyLevel: z.string(),
    personalityMarkers: z.array(z.string()),
    comparableTo: z.string(),
    score: z.number().min(0).max(10),
});

export const AnalysisSchema = z.object({
    hook: HookAnalysisSchema,
    structure: StructureAnalysisSchema,
    style: StyleAnalysisSchema,
    overallScore: z.number().min(0).max(10),
    topInsight: z.string(),
    actionableAdvice: z.string(),
});
