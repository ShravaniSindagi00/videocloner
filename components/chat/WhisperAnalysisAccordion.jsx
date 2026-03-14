"use client";

import { useState } from "react";
import tokens from "@/lib/design-tokens";

function toTitleCase(input) {
    return String(input)
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

function cleanupString(value) {
    return String(value || "")
        .replace(/^Content:\s*/i, "")
        .replace(/^\s*["'`]+|["'`]+\s*$/g, "")
        .replace(/\*\*/g, "")
        .replace(/\s*:\s*/g, ": ")
        .replace(/:{2,}/g, ":")
        .replace(/[ \t]+/g, " ")
        .trim();
}

function formatLooseText(value) {
    const cleaned = cleanupString(value)
        .replace(/\r\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n");

    const labelPattern = /\b(Type|Description|Effectiveness|Pattern|Sections|Tone|Pacing|Vibe|Text|Score|Strengths|HasCTA|BestFor|Justification|Energy|ComparableTo|VocabularyLevel|PersonalityMarkers):\s*/g;

    const normalized = cleaned
        .replace(labelPattern, "\n$1: ")
        .replace(/\n{2,}/g, "\n")
        .trim();

    return normalized || null;
}

function formatEntryValue(entryValue) {
    if (entryValue == null) return "";
    if (typeof entryValue === "string") {
        return tryFormatJsonString(entryValue) || cleanupString(entryValue);
    }
    if (Array.isArray(entryValue)) {
        return entryValue
            .map((item) => formatEntryValue(item))
            .filter(Boolean)
            .join(", ");
    }
    if (typeof entryValue === "object") {
        return Object.entries(entryValue)
            .map(([key, value]) => `${toTitleCase(key)}: ${formatEntryValue(value)}`)
            .join(" | ");
    }

    return String(entryValue);
}

function tryFormatJsonString(value) {
    const cleaned = cleanupString(value);

    if (!(cleaned.startsWith("{") || cleaned.startsWith("["))) {
        return null;
    }

    try {
        const parsed = JSON.parse(cleaned);
        if (Array.isArray(parsed)) {
            return parsed
                .map((item) => (typeof item === "object" && item !== null
                    ? Object.entries(item).map(([key, entryValue]) => `${toTitleCase(key)}: ${formatEntryValue(entryValue)}`).join("\n")
                    : String(item)))
                .join("\n\n");
        }

        return Object.entries(parsed)
            .map(([key, entryValue]) => `${toTitleCase(key)}: ${formatEntryValue(entryValue)}`)
            .join("\n");
    } catch {
        return null;
    }
}

function formatAnalysisValue(value) {
    if (!value) return null;

    if (typeof value === "string") {
        return tryFormatJsonString(value) || formatLooseText(value) || null;
    }

    if (Array.isArray(value)) {
        return value
            .map((item) => {
                if (typeof item === "string") return formatEntryValue(item);
                if (item && typeof item === "object") {
                    return Object.entries(item)
                        .map(([key, entryValue]) => `${toTitleCase(key)}: ${formatEntryValue(entryValue)}`)
                        .join(" | ");
                }

                return String(item ?? "");
            })
            .filter(Boolean)
            .join("\n");
    }

    if (typeof value === "object") {
        return Object.entries(value)
            .map(([key, entryValue]) => {
                const label = toTitleCase(key);

                if (Array.isArray(entryValue)) {
                    return `${label}: ${formatEntryValue(entryValue)}`;
                }

                if (entryValue && typeof entryValue === "object") {
                    return `${label}: ${formatEntryValue(entryValue)}`;
                }

                return `${label}: ${formatEntryValue(entryValue)}`;
            })
            .join("\n");
    }

    return String(value);
}

function Section({ title, value, mono = false }) {
    const content = formatAnalysisValue(value);
    if (!content) return null;

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: tokens.spacing[2] }}>
            <div
                style={{
                    fontSize: tokens.typography.fontSize.sm,
                    fontWeight: tokens.typography.fontWeight.semibold,
                    color: tokens.colors.text.primary,
                }}
            >
                {title}
            </div>
            <div
                style={{
                    fontSize: tokens.typography.fontSize.sm,
                    lineHeight: tokens.typography.lineHeight.relaxed,
                    color: tokens.colors.gray[700],
                    whiteSpace: "pre-wrap",
                    fontFamily: mono ? tokens.typography.fontFamily.mono : tokens.typography.fontFamily.sans,
                    background: "#fcfdff",
                    border: `1px solid ${tokens.colors.primary[100]}`,
                    borderRadius: tokens.borderRadius.md,
                    padding: tokens.spacing[4],
                    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.8)",
                }}
            >
                {content}
            </div>
        </div>
    );
}

export default function WhisperAnalysisAccordion({ loading = false, analysis }) {
    const [isExpanded, setIsExpanded] = useState(false);

    return (
        <div
            style={{
                border: `1px solid ${tokens.colors.gray[200]}`,
                borderRadius: tokens.borderRadius.xl,
                background: tokens.colors.background,
                overflow: "hidden",
                boxShadow: tokens.shadows.sm,
            }}
        >
            <button
                type="button"
                onClick={() => setIsExpanded((current) => !current)}
                style={{
                    width: "100%",
                    padding: `${tokens.spacing[4]} ${tokens.spacing[5]}`,
                    border: "none",
                    borderBottom: isExpanded ? `1px solid ${tokens.colors.gray[200]}` : "none",
                    background: "linear-gradient(180deg, #f8fbff 0%, #eef6ff 100%)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: tokens.spacing[3],
                    textAlign: "left",
                    cursor: "pointer",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: tokens.spacing[3] }}>
                    <div
                        style={{
                            width: 40,
                            height: 40,
                            borderRadius: tokens.borderRadius.lg,
                            background: "linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)",
                            color: tokens.colors.primary[700],
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                            border: `1px solid ${tokens.colors.primary[100]}`,
                        }}
                    >
                        <i className="fa-solid fa-brain" />
                    </div>
                    <div>
                        <div
                            style={{
                                fontSize: tokens.typography.fontSize.base,
                                fontWeight: tokens.typography.fontWeight.semibold,
                                color: tokens.colors.text.primary,
                            }}
                        >
                            AI Video Analysis
                        </div>
                        <div
                            style={{
                                fontSize: tokens.typography.fontSize.sm,
                                color: tokens.colors.text.secondary,
                                marginTop: 2,
                            }}
                        >
                            Read-only analysis preview for this source video.
                        </div>
                    </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: tokens.spacing[2], justifyContent: "flex-end" }}>
                    <span style={{ color: tokens.colors.primary[700], fontSize: tokens.typography.fontSize.sm }}>
                        <i className={`fa-solid ${isExpanded ? "fa-chevron-up" : "fa-chevron-down"}`} />
                    </span>
                </div>
            </button>

            {isExpanded && (
                <div
                    style={{
                        padding: tokens.spacing[5],
                        display: "flex",
                        flexDirection: "column",
                        gap: tokens.spacing[4],
                    }}
                >
                    {loading && (
                        <div style={{ color: tokens.colors.text.secondary, fontSize: tokens.typography.fontSize.sm }}>
                            Loading saved video analysis...
                        </div>
                    )}

                    {!loading && !analysis && (
                        <div style={{ color: tokens.colors.text.secondary, fontSize: tokens.typography.fontSize.sm }}>
                            Video analysis will appear here after the source video has been processed.
                        </div>
                    )}

                    {!loading && analysis && (
                        <>
                            <Section title="Top Insight" value={analysis.topInsight} />
                            <Section title="Audio Summary" value={analysis.audioSummary} />
                            <Section title="Visual Summary" value={analysis.visualSummary} />
                            <Section title="Hook Analysis" value={analysis.hook} />
                            <Section title="Structure Analysis" value={analysis.structure} />
                            <Section title="Style Analysis" value={analysis.style} />
                            <Section title="Transcript" value={analysis.fullText} />
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
