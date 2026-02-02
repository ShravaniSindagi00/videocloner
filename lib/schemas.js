import { z } from 'zod';

export const HookAnalysisSchema = z.object({
    score: z.number().min(0).max(10),
    openingText: z.string(),
    type: z.string(),
    strengths: z.array(z.string()),
});

export const StructureAnalysisSchema = z.object({
    score: z.number().min(0).max(10),
    type: z.string(),
    description: z.string(),
    bestFor: z.string(),
    justification: z.string(),
    ctaStatus: z.string(),
});

export const StyleAnalysisSchema = z.object({
    score: z.number().min(0).max(10),
    tags: z.array(z.string()),
    personalityMarkers: z.array(z.string()),
    styleResembles: z.string(),
});

export const AnalysisSchema = z.object({
    overallScore: z.number().min(0).max(10),
    overallJustification: z.string(),
    hook: HookAnalysisSchema,
    structure: StructureAnalysisSchema,
    style: StyleAnalysisSchema,
});
