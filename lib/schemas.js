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
});

export const ResearchDataSchema = z.object({
    topicType: z.enum(['technical', 'creative', 'historical', 'business']).optional(),
    summary: z.union([
        z.string(),
        z.object({
            bigIdea: z.string(),
            whyNow: z.string(),
            targetRelevance: z.string().optional()
        })
    ]),
    keyContext: z.array(z.object({
        year: z.string(),
        event: z.string(),
        significance: z.string().optional()
    })).optional(),
    timeline: z.array(z.object({
        period: z.string(),
        development: z.string(),
        impact: z.string().optional()
    })).optional(),
    keyFacts: z.array(z.object({
        title: z.string(),
        description: z.string(),
        analogy: z.string().optional(),
        shockScore: z.number().min(1).max(10),
        visualCue: z.string().optional(),
        source: z.string().optional()
    })),
    stats: z.array(z.object({
        title: z.string(),
        value: z.string(),
        comparison: z.string().optional(),
        shockScore: z.number().min(1).max(10),
        source: z.string().optional()
    })).optional(),
    interestingStats: z.array(z.object({ // Backwards compatibility
        title: z.string(),
        number: z.string(),
        comparison: z.string().optional(),
        shockScore: z.number().min(1).max(10)
    })).optional(),
    misconceptions: z.array(z.object({
        myth: z.string(),
        truth: z.string(),
        explanation: z.string().optional(),
        analogy: z.string().optional(),
        shockScore: z.number().min(1).max(10)
    })).optional(),
    techniques: z.array(z.object({
        name: z.string(),
        description: z.string(),
        outcome: z.string().optional()
    })).optional(),
    examples: z.array(z.object({
        title: z.string(),
        description: z.string(),
        keyTakeaway: z.string().optional()
    })).optional(),
    commonMistakes: z.array(z.object({
        mistake: z.string(),
        fix: z.string()
    })).optional(),
    eli5: z.string().optional(),
    howItWorks: z.string().optional(), // Backwards compatibility
    realWorldCases: z.array(z.object({
        who: z.string().optional(),
        what: z.string().optional(),
        impact: z.string().optional(),
        subject: z.string().optional(), // Legacy
        interaction: z.string().optional() // Legacy
    })).optional(),
    contrastMoments: z.array(z.string()).optional(),
    lastingImpact: z.string().optional(),
    viralAngles: z.array(z.object({
        title: z.string().optional(), // Legacy
        hookIdea: z.string().optional(),
        strategy: z.string(),
        shockScore: z.number().min(1).max(10),
        platform: z.string().optional()
    })),
    platformNotes: z.object({
        tiktok: z.string().optional(),
        youtube: z.string().optional(),
        instagram: z.string().optional()
    }).optional()
});
