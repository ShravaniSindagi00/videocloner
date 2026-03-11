"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import Layout from "@/components/Layout";
import BlueprintAccordion from "@/components/chat/BlueprintAccordion";
import WhisperAnalysisAccordion from "@/components/chat/WhisperAnalysisAccordion";
import VideoPlayer from "@/components/VideoPlayer";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import tokens, { components } from "@/lib/design-tokens";
import { FEATURES, hasFeature } from "@/lib/features";
import useAuth from "@/hooks/useAuth";
import { extractVideoMeta } from "@/utils/extractVideoMeta";

const panelWidths = {
    left: 340,
    right: 300,
    collapsed: 72,
};

const styles = {
    shell: {
        minHeight: "calc(100vh - 64px)",
        background: `linear-gradient(180deg, ${tokens.colors.gray[50]} 0%, ${tokens.colors.background} 100%)`,
        padding: tokens.spacing[6],
    },
    workspace: {
        display: "grid",
        gridTemplateColumns: `${panelWidths.left}px minmax(0, 1fr) ${panelWidths.right}px`,
        gap: tokens.spacing[5],
        height: "calc(100vh - 112px)",
        minHeight: 720,
    },
    panel: {
        ...components.card.base,
        padding: tokens.spacing[5],
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        overflow: "hidden",
    },
    collapsedPanel: {
        ...components.card.base,
        padding: tokens.spacing[3],
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: 0,
        overflow: "hidden",
    },
    panelHeader: {
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: tokens.spacing[3],
        marginBottom: tokens.spacing[4],
    },
    panelTitle: {
        fontSize: tokens.typography.fontSize.lg,
        fontWeight: tokens.typography.fontWeight.semibold,
        color: tokens.colors.text.primary,
        marginBottom: 2,
    },
    panelSubtitle: {
        fontSize: tokens.typography.fontSize.sm,
        color: tokens.colors.text.secondary,
    },
    panelSectionLabel: {
        fontSize: tokens.typography.fontSize.xs,
        fontWeight: tokens.typography.fontWeight.bold,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color: tokens.colors.text.tertiary,
        marginBottom: tokens.spacing[3],
    },
    chatPanel: {
        ...components.card.base,
        padding: 0,
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        overflow: "hidden",
        background: `linear-gradient(180deg, ${tokens.colors.background} 0%, ${tokens.colors.gray[50]} 100%)`,
    },
    chatHeader: {
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: tokens.spacing[4],
        padding: `${tokens.spacing[5]} ${tokens.spacing[6]}`,
        borderBottom: `1px solid ${tokens.colors.gray[200]}`,
        background: "rgba(255,255,255,0.92)",
        backdropFilter: "blur(10px)",
    },
    chatTitleBlock: {
        minWidth: 0,
    },
    chatTitle: {
        fontSize: tokens.typography.fontSize.xl,
        fontWeight: tokens.typography.fontWeight.bold,
        color: tokens.colors.text.primary,
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
    },
    chatSubtitle: {
        fontSize: tokens.typography.fontSize.sm,
        color: tokens.colors.text.secondary,
        marginTop: 2,
    },
    chatStatus: {
        display: "inline-flex",
        alignItems: "center",
        gap: tokens.spacing[2],
        padding: `${tokens.spacing[1]} ${tokens.spacing[3]}`,
        borderRadius: tokens.borderRadius.full,
        background: tokens.colors.primary[50],
        color: tokens.colors.primary[700],
        fontSize: tokens.typography.fontSize.sm,
        fontWeight: tokens.typography.fontWeight.medium,
        whiteSpace: "nowrap",
    },
    chatHeaderActions: {
        display: "flex",
        alignItems: "center",
        gap: tokens.spacing[2],
    },
    creditPill: {
        display: "inline-flex",
        alignItems: "center",
        gap: tokens.spacing[2],
        padding: `${tokens.spacing[2]} ${tokens.spacing[3]}`,
        borderRadius: tokens.borderRadius.full,
        background: tokens.colors.success[50],
        color: tokens.colors.success[700],
        fontSize: tokens.typography.fontSize.sm,
        fontWeight: tokens.typography.fontWeight.semibold,
        whiteSpace: "nowrap",
    },
    chatScroll: {
        flex: 1,
        minHeight: 0,
        overflowY: "auto",
        padding: tokens.spacing[6],
    },
    chatContent: {
        maxWidth: 920,
        margin: "0 auto",
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[4],
    },
    loadOlderRow: {
        display: "flex",
        justifyContent: "center",
    },
    loadOlderButton: {
        border: `1px solid ${tokens.colors.gray[200]}`,
        borderRadius: tokens.borderRadius.full,
        background: "rgba(255,255,255,0.95)",
        color: tokens.colors.text.secondary,
        padding: `${tokens.spacing[2]} ${tokens.spacing[4]}`,
        fontSize: tokens.typography.fontSize.sm,
        cursor: "pointer",
        transition: tokens.transitions.base,
        boxShadow: tokens.shadows.sm,
    },
    emptyState: {
        ...components.card.base,
        padding: tokens.spacing[6],
        background: `linear-gradient(135deg, ${tokens.colors.gray[50]} 0%, ${tokens.colors.background} 100%)`,
    },
    emptyTitle: {
        fontSize: tokens.typography.fontSize["2xl"],
        fontWeight: tokens.typography.fontWeight.bold,
        color: tokens.colors.text.primary,
        marginBottom: tokens.spacing[2],
    },
    emptyDescription: {
        fontSize: tokens.typography.fontSize.base,
        color: tokens.colors.text.secondary,
        marginBottom: tokens.spacing[4],
    },
    lockHint: {
        display: "inline-flex",
        alignItems: "center",
        gap: tokens.spacing[2],
        marginBottom: tokens.spacing[3],
        padding: `${tokens.spacing[2]} ${tokens.spacing[3]}`,
        borderRadius: tokens.borderRadius.full,
        background: tokens.colors.warning[50],
        color: tokens.colors.warning[700],
        fontSize: tokens.typography.fontSize.sm,
        fontWeight: tokens.typography.fontWeight.medium,
    },
    textarea: {
        width: "100%",
        minHeight: 120,
        resize: "vertical",
        border: `1px solid ${tokens.colors.gray[300]}`,
        borderRadius: tokens.borderRadius.lg,
        padding: tokens.spacing[4],
        fontSize: tokens.typography.fontSize.base,
        lineHeight: tokens.typography.lineHeight.normal,
        fontFamily: "inherit",
        color: tokens.colors.text.primary,
        background: tokens.colors.background,
        outline: "none",
        transition: tokens.transitions.base,
    },
    messageRow: {
        display: "flex",
    },
    messageStack: {
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[2],
        maxWidth: "82%",
    },
    messageBubbleBase: {
        borderRadius: tokens.borderRadius.xl,
        padding: `${tokens.spacing[4]} ${tokens.spacing[5]}`,
        fontSize: tokens.typography.fontSize.base,
        lineHeight: tokens.typography.lineHeight.relaxed,
        boxShadow: tokens.shadows.sm,
        overflowWrap: "anywhere",
    },
    assistantBubble: {
        background: tokens.colors.background,
        border: `1px solid ${tokens.colors.gray[200]}`,
        color: tokens.colors.text.primary,
    },
    userBubble: {
        background: "linear-gradient(135deg, #eef4ff 0%, #dbe8ff 100%)",
        color: tokens.colors.primary[700],
        border: `1px solid ${tokens.colors.primary[100]}`,
    },
    messageCharge: {
        alignSelf: "flex-start",
        fontSize: tokens.typography.fontSize.sm,
        color: tokens.colors.text.secondary,
        marginTop: 2,
        display: "inline-flex",
        alignItems: "center",
        gap: tokens.spacing[2],
    },
    messageChargePending: {
        alignSelf: "flex-start",
        fontSize: tokens.typography.fontSize.sm,
        color: tokens.colors.warning[700],
        marginTop: 2,
    },
    messageChargeDetail: {
        alignSelf: "flex-start",
        fontSize: tokens.typography.fontSize.sm,
        color: tokens.colors.text.tertiary,
        marginTop: 2,
    },
    chargeToggle: {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: 20,
        height: 20,
        borderRadius: tokens.borderRadius.full,
        background: tokens.colors.warning[50],
        color: tokens.colors.warning[700],
        cursor: "pointer",
        fontSize: "10px",
        border: `1px solid ${tokens.colors.warning[100]}`,
        padding: 0,
        boxShadow: tokens.shadows.sm,
    },
    chargeBreakdown: {
        alignSelf: "flex-start",
        marginTop: 4,
        padding: `${tokens.spacing[2]} ${tokens.spacing[3]}`,
        borderRadius: tokens.borderRadius.md,
        background: tokens.colors.gray[50],
        border: `1px solid ${tokens.colors.gray[200]}`,
        fontSize: tokens.typography.fontSize.sm,
        color: tokens.colors.text.secondary,
        lineHeight: tokens.typography.lineHeight.normal,
        whiteSpace: "normal",
    },
    composer: {
        borderTop: `1px solid ${tokens.colors.gray[200]}`,
        background: "rgba(255,255,255,0.94)",
        backdropFilter: "blur(10px)",
        padding: tokens.spacing[5],
    },
    composerInner: {
        maxWidth: 920,
        margin: "0 auto",
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[3],
    },
    composerBox: {
        display: "flex",
        gap: tokens.spacing[3],
        alignItems: "flex-end",
        padding: tokens.spacing[3],
        border: `1px solid ${tokens.colors.gray[200]}`,
        borderRadius: tokens.borderRadius.xl,
        background: tokens.colors.background,
        boxShadow: tokens.shadows.sm,
    },
    composerHint: {
        fontSize: tokens.typography.fontSize.sm,
        color: tokens.colors.text.secondary,
    },
    inlineTextarea: {
        flex: 1,
        minHeight: 56,
        maxHeight: 160,
        resize: "none",
        border: "none",
        outline: "none",
        fontFamily: "inherit",
        fontSize: tokens.typography.fontSize.base,
        lineHeight: tokens.typography.lineHeight.normal,
        color: tokens.colors.text.primary,
        background: "transparent",
        padding: `${tokens.spacing[2]} ${tokens.spacing[2]}`,
    },
    collapsedTab: {
        width: "100%",
        height: 100,
        borderRadius: tokens.borderRadius.lg,
        border: `1px solid ${tokens.colors.gray[200]}`,
        background: tokens.colors.gray[50],
        color: tokens.colors.text.secondary,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: tokens.spacing[3],
        cursor: "pointer",
        transition: tokens.transitions.base,
    },
    iconButton: {
        width: 44,
        height: 44,
        borderRadius: tokens.borderRadius.full,
        border: `1px solid ${tokens.colors.gray[200]}`,
        background: tokens.colors.background,
        color: tokens.colors.text.secondary,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        transition: tokens.transitions.base,
        boxShadow: tokens.shadows.sm,
    },
    panelIconButton: {
        width: 36,
        height: 36,
        borderRadius: tokens.borderRadius.full,
        border: `1px solid ${tokens.colors.gray[200]}`,
        background: tokens.colors.background,
        color: tokens.colors.text.secondary,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        transition: tokens.transitions.base,
    },
    keyboardHint: {
        fontSize: tokens.typography.fontSize.xs,
        color: tokens.colors.text.tertiary,
        whiteSpace: "nowrap",
    },
    list: {
        display: "flex",
        flexDirection: "column",
        gap: tokens.spacing[3],
        overflowY: "auto",
        minHeight: 0,
    },
    historyItem: {
        border: `1px solid ${tokens.colors.gray[200]}`,
        borderRadius: tokens.borderRadius.lg,
        padding: tokens.spacing[4],
        background: tokens.colors.background,
        cursor: "pointer",
        transition: tokens.transitions.base,
    },
    historyTitle: {
        fontSize: tokens.typography.fontSize.base,
        fontWeight: tokens.typography.fontWeight.semibold,
        color: tokens.colors.text.primary,
        marginBottom: tokens.spacing[1],
    },
    historyMeta: {
        fontSize: tokens.typography.fontSize.sm,
        color: tokens.colors.text.secondary,
    },
    historyRow: {
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: tokens.spacing[3],
    },
    historyText: {
        minWidth: 0,
        flex: 1,
    },
    mutedBox: {
        border: `1px dashed ${tokens.colors.gray[300]}`,
        borderRadius: tokens.borderRadius.lg,
        background: tokens.colors.gray[50],
        color: tokens.colors.text.secondary,
        padding: tokens.spacing[4],
        textAlign: "center",
        fontSize: tokens.typography.fontSize.sm,
    },
    mutedBoxHighlighted: {
        border: `3px dashed ${tokens.colors.warning[700]}`,
        background: tokens.colors.gray[50],
    },
    videoCard: {
        border: `1px solid ${tokens.colors.gray[200]}`,
        borderRadius: tokens.borderRadius.lg,
        overflow: "hidden",
        background: tokens.colors.background,
        boxShadow: tokens.shadows.sm,
        marginBottom: tokens.spacing[4],
    },
    helperCard: {
        borderRadius: tokens.borderRadius.lg,
        padding: tokens.spacing[4],
        background: tokens.colors.primary[50],
        border: `1px solid ${tokens.colors.primary[100]}`,
    },
    helperTitle: {
        fontSize: tokens.typography.fontSize.sm,
        fontWeight: tokens.typography.fontWeight.semibold,
        color: tokens.colors.primary[700],
        marginBottom: tokens.spacing[1],
    },
    helperText: {
        fontSize: tokens.typography.fontSize.sm,
        color: tokens.colors.text.secondary,
    },
    buttonRow: {
        display: "flex",
        gap: tokens.spacing[2],
        alignItems: "center",
        flexWrap: "wrap",
    },
    pickerTrigger: {
        width: "100%",
        border: `1px dashed ${tokens.colors.gray[300]}`,
        borderRadius: tokens.borderRadius.lg,
        background: tokens.colors.gray[50],
        color: tokens.colors.text.secondary,
        padding: tokens.spacing[4],
        textAlign: "center",
        cursor: "pointer",
        transition: tokens.transitions.base,
    },
    pickerTriggerHighlighted: {},
    pickerGrid: {
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: tokens.spacing[4],
    },
    pickerToolbar: {
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        gap: tokens.spacing[3],
        marginBottom: tokens.spacing[4],
    },
    pickerChannelList: {
        display: "flex",
        gap: tokens.spacing[3],
        overflowX: "auto",
        paddingBottom: tokens.spacing[1],
    },
    pickerChannelCard: {
        display: "flex",
        alignItems: "center",
        gap: tokens.spacing[3],
        minWidth: 188,
        padding: tokens.spacing[3],
        borderRadius: tokens.borderRadius.lg,
        border: `1px solid ${tokens.colors.gray[200]}`,
        background: tokens.colors.background,
        cursor: "pointer",
        transition: tokens.transitions.base,
        textAlign: "left",
        boxShadow: tokens.shadows.sm,
    },
    pickerAllChannelsCard: {
        justifyContent: "center",
    },
    pickerChannelAvatarWrap: {
        position: "relative",
        width: 42,
        height: 42,
        flexShrink: 0,
    },
    pickerChannelAvatar: {
        width: 42,
        height: 42,
        borderRadius: tokens.borderRadius.full,
        objectFit: "cover",
        border: `1px solid ${tokens.colors.gray[200]}`,
        background: tokens.colors.gray[100],
    },
    pickerChannelPlatformBadge: {
        position: "absolute",
        right: -2,
        bottom: -2,
        width: 16,
        height: 16,
        borderRadius: tokens.borderRadius.full,
        background: tokens.colors.background,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: tokens.shadows.sm,
        fontSize: 8,
    },
    pickerChannelText: {
        minWidth: 0,
        display: "flex",
        flexDirection: "column",
        gap: 2,
    },
    pickerChannelName: {
        fontSize: tokens.typography.fontSize.sm,
        fontWeight: tokens.typography.fontWeight.semibold,
        color: tokens.colors.text.primary,
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
    },
    pickerChannelHandle: {
        fontSize: tokens.typography.fontSize.xs,
        color: tokens.colors.text.secondary,
        whiteSpace: "nowrap",
        overflow: "hidden",
        textOverflow: "ellipsis",
    },
    pickerScrollArea: {
        maxHeight: "68vh",
        overflowY: "auto",
        paddingRight: tokens.spacing[1],
    },
    pickerCard: {
        border: `1px solid ${tokens.colors.gray[200]}`,
        borderRadius: tokens.borderRadius.lg,
        background: tokens.colors.background,
        overflow: "hidden",
        cursor: "pointer",
        transition: tokens.transitions.base,
        boxShadow: tokens.shadows.sm,
    },
    pickerThumb: {
        width: "100%",
        aspectRatio: "9 / 14",
        objectFit: "cover",
        background: tokens.colors.gray[100],
    },
    pickerBody: {
        padding: tokens.spacing[3],
    },
    pickerTitle: {
        fontSize: tokens.typography.fontSize.sm,
        fontWeight: tokens.typography.fontWeight.semibold,
        color: tokens.colors.text.primary,
        lineHeight: tokens.typography.lineHeight.normal,
        display: "-webkit-box",
        WebkitLineClamp: 2,
        WebkitBoxOrient: "vertical",
        overflow: "hidden",
        minHeight: 36,
    },
    pickerMeta: {
        marginTop: tokens.spacing[2],
        fontSize: tokens.typography.fontSize.xs,
        color: tokens.colors.text.secondary,
        textTransform: "capitalize",
    },
};

function SidebarHeader({ title, subtitle, action }) {
    return (
        <div style={styles.panelHeader}>
            <div>
                <div style={styles.panelTitle}>{title}</div>
                <div style={styles.panelSubtitle}>{subtitle}</div>
            </div>
            {action}
        </div>
    );
}

function CollapseToggle({ collapsed, label, onClick, icon, shortcut }) {
    const tooltip = collapsed
        ? `Show ${label}${shortcut ? ` (${shortcut})` : ""}`
        : `Collapse panel${shortcut ? ` (${shortcut})` : ""}`;

    return (
        <button
            type="button"
            onClick={onClick}
            style={{
                ...styles.panelIconButton,
                border: `1px solid ${tokens.colors.gray[200]}`,
            }}
            title={tooltip}
            aria-label={tooltip}
        >
            <i className={icon} />
        </button>
    );
}

function CollapsedSidebar({ icon, title, onExpand, stacked = false, shortcut }) {
    const tooltip = `${title}${shortcut ? ` (${shortcut})` : ""}`;

    return (
        <div style={{
            ...styles.collapsedPanel,
            ...(stacked ? {
                width: "100%",
            } : {}),
        }}>
            <button
                type="button"
                onClick={onExpand}
                style={{
                    ...styles.collapsedTab,
                    ...(stacked ? {
                        height: 64,
                        width: "100%",
                        alignSelf: "stretch",
                    } : {}),
                }}
                aria-label={tooltip}
                title={tooltip}
            >
                <i className={icon} style={{ fontSize: tokens.typography.fontSize.lg }} />
            </button>
        </div>
    );
}

function mergeMessagesWithCharges(messageRows = [], chargeRows = []) {
    const nextMessages = messageRows.map((message) => ({ ...message }));
    const availableCharges = [...chargeRows];
    const previousUserByAssistantIndex = new Map();

    let lastUserContent = "";
    nextMessages.forEach((message, index) => {
        if (message.role === "user") {
            lastUserContent = String(message.content || "").trim();
            return;
        }

        if (message.role === "assistant") {
            previousUserByAssistantIndex.set(index, lastUserContent);
        }
    });

    const applyCharge = (messageIndex, charge) => {
        nextMessages[messageIndex] = {
            ...nextMessages[messageIndex],
            requestId: nextMessages[messageIndex].requestId || charge.request_id,
            billing: {
                actualCost: charge.actual_cost ?? 0,
                status: charge.status,
                explanation: charge.metadata?.billingBreakdown?.explanation || null,
                breakdown: charge.metadata?.billingBreakdown?.items || [],
            },
        };
    };

    nextMessages.forEach((message, index) => {
        if (message.role !== "assistant" || !message.requestId) return;

        const matchingChargeIndex = availableCharges.findIndex((charge) => charge?.request_id === message.requestId);
        if (matchingChargeIndex === -1) return;

        const [charge] = availableCharges.splice(matchingChargeIndex, 1);
        applyCharge(index, charge);
    });

    nextMessages.forEach((message, index) => {
        if (message.role !== "assistant") return;
        if (message.billing?.actualCost > 0) return;

        const previousUserText = previousUserByAssistantIndex.get(index);
        const matchingUserChargeIndex = availableCharges.findIndex((charge) => {
            const billedUserMessage = String(charge?.metadata?.userMessage || "").trim();
            return billedUserMessage && previousUserText && billedUserMessage === previousUserText;
        });

        if (matchingUserChargeIndex !== -1) {
            const [charge] = availableCharges.splice(matchingUserChargeIndex, 1);
            applyCharge(index, charge);
            return;
        }

        const messageText = String(message.content || "").trim();
        if (!messageText) return;

        const matchingChargeIndex = availableCharges.findIndex((charge) => {
            const preview = String(charge?.metadata?.assistantPreview || "").trim();
            return preview && (messageText.startsWith(preview) || preview.startsWith(messageText));
        });

        if (matchingChargeIndex === -1) return;

        const [charge] = availableCharges.splice(matchingChargeIndex, 1);
        applyCharge(index, charge);
    });

    nextMessages.forEach((message, index) => {
        if (message.role !== "assistant" || message.billing?.actualCost > 0) return;
        const charge = availableCharges.shift();
        if (!charge) return;
        applyCharge(index, charge);
    });

    return nextMessages;
}

export default function ContentStudioPage() {
    const { chatId } = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { user } = useAuth();

    const [chat, setChat] = useState(null);
    const [messages, setMessages] = useState([]);
    const [history, setHistory] = useState([]);
    const [activeVideo, setActiveVideo] = useState(null);
    const [inputValue, setInputValue] = useState("");
    const [initialPrompt, setInitialPrompt] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [isLoadingOlderMessages, setIsLoadingOlderMessages] = useState(false);
    const [hasOlderMessages, setHasOlderMessages] = useState(false);
    const [messagesCursor, setMessagesCursor] = useState(null);
    const [isVideoPanelCollapsed, setIsVideoPanelCollapsed] = useState(false);
    const [isHistoryPanelCollapsed, setIsHistoryPanelCollapsed] = useState(false);
    const [isStackedLayout, setIsStackedLayout] = useState(false);
    const [showVideoPicker, setShowVideoPicker] = useState(false);
    const [videoPickerItems, setVideoPickerItems] = useState([]);
    const [videoPickerCursor, setVideoPickerCursor] = useState(null);
    const [videoPickerLoading, setVideoPickerLoading] = useState(false);
    const [creatorLookup, setCreatorLookup] = useState(new Map());
    const [videoPickerChannel, setVideoPickerChannel] = useState("");
    const [tokenBalance, setTokenBalance] = useState(null);
    const [expandedChargeMessageId, setExpandedChargeMessageId] = useState(null);
    const [whisperAnalysis, setWhisperAnalysis] = useState(null);
    const [isWhisperAnalysisLoading, setIsWhisperAnalysisLoading] = useState(false);

    const endRef = useRef(null);
    const chatScrollRef = useRef(null);
    const videoPickerLoadingRef = useRef(false);
    const hasInitialGoal = messages.length > 0;
    const hasSourceVideo = Boolean(chat?.video_url || activeVideo?.url || searchParams.get("videoUrl"));
    const isWhisperPreviewEligible = hasFeature(user, FEATURES.AI_VIDEO_ANALYSIS_PREVIEW);
    const creatorOptions = Array.from(creatorLookup.values()).sort((a, b) =>
        String(a?.name || a?.handle || "").localeCompare(String(b?.name || b?.handle || ""))
    );
    const videoPickerLabel = videoPickerChannel
        ? creatorOptions.find((creator) => String(creator.id) === String(videoPickerChannel))?.name || "Selected channel"
        : "All channels";

    const fetchChatPage = useCallback(async (targetChatId, cursor = null) => {
        const params = new URLSearchParams({ limit: "30" });
        if (cursor?.beforeCreatedAt) params.set("beforeCreatedAt", cursor.beforeCreatedAt);
        if (cursor?.beforeId) params.set("beforeId", cursor.beforeId);

        const res = await fetch(`/api/chats/${targetChatId}?${params.toString()}`);
        return res.json();
    }, []);

    const loadChat = useCallback(async () => {
        const fallbackVideoUrl = searchParams.get("videoUrl");

        if (chatId === "new") {
            const vUrl = fallbackVideoUrl;

            setChat({
                title: searchParams.get("videoTitle") || "New Studio Session",
                video_url: vUrl || null,
            });

            setMessages([]);
            setMessagesCursor(null);
            setHasOlderMessages(false);
            setActiveVideo(vUrl ? extractVideoMeta(vUrl) : null);
            return;
        }

        const data = await fetchChatPage(chatId);
        const resolvedVideoUrl = data.chat?.video_url || fallbackVideoUrl || null;

        setChat({
            ...data.chat,
            video_url: resolvedVideoUrl,
        });
        setMessages(mergeMessagesWithCharges(data.messages || [], data.charges || []));
        setMessagesCursor(data.nextCursor || null);
        setHasOlderMessages(Boolean(data.hasMore));
        setActiveVideo(resolvedVideoUrl ? extractVideoMeta(resolvedVideoUrl) : null);
    }, [chatId, fetchChatPage, searchParams]);

    const fetchHistory = useCallback(async () => {
        if (!user?.id) return;

        const res = await fetch(`/api/chats?userId=${user.id}&type=video`);
        const data = await res.json();

        setHistory(data.chats || []);
    }, [user]);

    useEffect(() => {
        loadChat();
        fetchHistory();
    }, [loadChat, fetchHistory]);

    useEffect(() => {
        if (typeof window === "undefined") return;

        const syncPanelsForViewport = () => {
            const width = window.innerWidth;
            const compact = width < 1280;
            const stacked = width < 960;

            setIsStackedLayout(stacked);
            setIsVideoPanelCollapsed(compact);
            setIsHistoryPanelCollapsed(compact);
        };

        syncPanelsForViewport();
        window.addEventListener("resize", syncPanelsForViewport);
        return () => window.removeEventListener("resize", syncPanelsForViewport);
    }, []);

    useEffect(() => {
        if (typeof window === "undefined") return;

        const isEditableTarget = (target) => {
            if (!(target instanceof HTMLElement)) return false;
            const tagName = target.tagName?.toLowerCase();
            return tagName === "input" || tagName === "textarea" || target.isContentEditable;
        };

        const handleKeydown = (event) => {
            if (event.metaKey || event.ctrlKey || event.altKey || isEditableTarget(event.target)) {
                return;
            }

            if (event.key === "[") {
                event.preventDefault();
                setIsVideoPanelCollapsed((current) => !current);
            }

            if (event.key === "]") {
                event.preventDefault();
                setIsHistoryPanelCollapsed((current) => !current);
            }
        };

        window.addEventListener("keydown", handleKeydown);
        return () => window.removeEventListener("keydown", handleKeydown);
    }, []);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isTyping]);

    const loadOlderMessages = useCallback(async () => {
        if (!chatId || chatId === "new" || !messagesCursor || isLoadingOlderMessages) return;

        const container = chatScrollRef.current;
        const previousHeight = container?.scrollHeight || 0;
        const previousTop = container?.scrollTop || 0;

        setIsLoadingOlderMessages(true);
        try {
            const data = await fetchChatPage(chatId, messagesCursor);
            setMessages((current) => mergeMessagesWithCharges([...(data.messages || []), ...current], data.charges || []));
            setMessagesCursor(data.nextCursor || null);
            setHasOlderMessages(Boolean(data.hasMore));

            requestAnimationFrame(() => {
                if (!container) return;
                const nextHeight = container.scrollHeight;
                container.scrollTop = previousTop + (nextHeight - previousHeight);
            });
        } finally {
            setIsLoadingOlderMessages(false);
        }
    }, [chatId, fetchChatPage, isLoadingOlderMessages, messagesCursor]);

    useEffect(() => {
        if (!user?.id) return;

        const loadCreators = async () => {
            const res = await fetch(`/api/creators?userId=${user.id}`);
            const data = await res.json();
            const nextLookup = new Map(
                (data || []).map((creator) => [String(creator.id), creator])
            );
            setCreatorLookup(nextLookup);
        };

        loadCreators();
    }, [user?.id]);

    const refreshTokenBalance = useCallback(async () => {
        if (!user?.id) return;

        try {
            const res = await fetch(`/api/credits?userId=${user.id}`);
            if (!res.ok) return;
            const data = await res.json();
            if (typeof data?.balance === "number") {
                setTokenBalance(data.balance);
            }
        } catch {
            // Ignore balance refresh failures in the UI.
        }
    }, [user?.id]);

    useEffect(() => {
        refreshTokenBalance();
    }, [refreshTokenBalance]);

    useEffect(() => {
        if (!isWhisperPreviewEligible || !user?.id || !activeVideo?.id || !activeVideo?.platform) {
            setWhisperAnalysis(null);
            setIsWhisperAnalysisLoading(false);
            return;
        }

        let cancelled = false;

        const loadWhisperAnalysis = async () => {
            setIsWhisperAnalysisLoading(true);

            try {
                const params = new URLSearchParams({
                    videoId: activeVideo.id,
                    userId: String(user.id),
                    platform: activeVideo.platform,
                });

                const res = await fetch(`/api/video/analysis?${params.toString()}`);

                if (!res.ok) {
                    if (!cancelled) {
                        setWhisperAnalysis(null);
                    }
                    return;
                }

                const data = await res.json();

                if (!cancelled) {
                    setWhisperAnalysis(data?.exists ? {
                        ...data.analysis,
                        fullText: data.fullText || "",
                    } : null);
                }
            } catch {
                if (!cancelled) {
                    setWhisperAnalysis(null);
                }
            } finally {
                if (!cancelled) {
                    setIsWhisperAnalysisLoading(false);
                }
            }
        };

        loadWhisperAnalysis();

        return () => {
            cancelled = true;
        };
    }, [activeVideo?.id, activeVideo?.platform, isWhisperPreviewEligible, user?.id, messages.length]);

    const isNewLineShortcut = (event) => event.shiftKey || event.metaKey || event.ctrlKey;
    const getCreatorAvatarUrl = (creator) => {
        if (!creator?.avatar_url) {
            return `https://ui-avatars.com/api/?name=${encodeURIComponent(creator?.name || creator?.handle || "Creator")}&background=random`;
        }

        if (
            creator.avatar_url.includes("cloudinary.com") ||
            creator.avatar_url.includes("r2.dev") ||
            creator.avatar_url.includes("cdn.emulaince.com")
        ) {
            return creator.avatar_url;
        }

        return `/api/image-proxy?url=${encodeURIComponent(creator.avatar_url)}`;
    };

    const getPlatformIconClass = (platform) => (
        platform === "tiktok"
            ? "fa-brands fa-tiktok"
            : platform === "instagram"
                ? "fa-brands fa-instagram"
                : "fa-brands fa-youtube"
    );

    const fetchVideoPickerPage = useCallback(async ({ cursor = null, mode = "append" } = {}) => {
        if (!user?.id) return;
        if (videoPickerLoadingRef.current && mode !== "reset") return;
        if (mode === "append" && !cursor) return;

        videoPickerLoadingRef.current = true;
        setVideoPickerLoading(true);
        try {
            const params = new URLSearchParams({
                userId: String(user.id),
                limit: "12",
            });
            if (videoPickerChannel) params.set("channel", videoPickerChannel);

            if (cursor?.cursorPublishedAt) params.set("cursorPublishedAt", cursor.cursorPublishedAt);
            if (cursor?.cursorVideoId) params.set("cursorVideoId", cursor.cursorVideoId);
            if (cursor?.cursorViews) params.set("cursorViews", cursor.cursorViews);
            if (cursor?.cursorEngagement) params.set("cursorEngagement", cursor.cursorEngagement);

            const res = await fetch(`/api/video?${params.toString()}`);
            const data = await res.json();

            const items = (data.data || []).map((item) => {
                const creator = creatorLookup.get(String(item.creator_id));
                const handle = creator?.handle ? String(creator.handle).replace(/^@/, "") : null;

                let videoUrl = null;
                if (item.platform === "youtube") {
                    videoUrl = `https://www.youtube.com/watch?v=${item.id}`;
                } else if (item.platform === "instagram") {
                    videoUrl = `https://www.instagram.com/reel/${item.id}/`;
                } else if (item.platform === "tiktok" && handle) {
                    videoUrl = `https://www.tiktok.com/@${handle}/video/${item.id}`;
                }

                return {
                    ...item,
                    creator,
                    videoUrl,
                };
            }).filter((item) => item.videoUrl);

            setVideoPickerItems((current) => (mode === "append" ? [...current, ...items] : items));
            setVideoPickerCursor(data.nextCursor || null);
        } finally {
            videoPickerLoadingRef.current = false;
            setVideoPickerLoading(false);
        }
    }, [creatorLookup, user?.id, videoPickerChannel]);

    const openVideoPicker = useCallback(() => {
        setShowVideoPicker(true);
    }, []);

    useEffect(() => {
        if (!showVideoPicker) return;
        fetchVideoPickerPage({ mode: "reset" });
    }, [fetchVideoPickerPage, showVideoPicker, videoPickerChannel]);

    const handleVideoPickerScroll = useCallback((event) => {
        const target = event.currentTarget;
        const remaining = target.scrollHeight - target.scrollTop - target.clientHeight;

        if (remaining < 240 && videoPickerCursor && !videoPickerLoadingRef.current) {
            fetchVideoPickerPage({ cursor: videoPickerCursor, mode: "append" });
        }
    }, [fetchVideoPickerPage, videoPickerCursor]);

    const handleChannelStripWheel = useCallback((event) => {
        const target = event.currentTarget;
        const hasHorizontalOverflow = target.scrollWidth > target.clientWidth;
        if (!hasHorizontalOverflow) return;

        const delta = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
        if (!delta) return;

        event.preventDefault();
        target.scrollLeft += delta;
    }, []);

    const attachVideoToSession = (item) => {
        setActiveVideo(extractVideoMeta(item.videoUrl));
        setChat((current) => ({
            ...(current || {}),
            title: item.title || current?.title || "New Studio Session",
            video_url: item.videoUrl,
        }));
        setShowVideoPicker(false);
    };

    const handlePromptFocus = (event) => {
        event.currentTarget.style.borderColor = tokens.colors.primary[500];
        event.currentTarget.style.boxShadow = `0 0 0 3px ${tokens.colors.primary[50]}`;
    };

    const handlePromptBlur = (event) => {
        event.currentTarget.style.borderColor = tokens.colors.gray[300];
        event.currentTarget.style.boxShadow = "none";
    };

    const softDeleteChat = useCallback(async (targetChatId) => {
        if (!targetChatId || targetChatId === "new") return;

        const confirmed = window.confirm("Delete this chat?");
        if (!confirmed) return;

        const res = await fetch(`/api/chats/${targetChatId}`, {
            method: "DELETE",
        });

        if (!res.ok) return;

        setHistory((current) => current.filter((item) => item.id !== targetChatId));

        if (targetChatId === chatId) {
            router.push("/content-studio/new");
            return;
        }

        fetchHistory();
    }, [chatId, fetchHistory, router]);

    const fetchChargeStatus = useCallback(async (requestId, attempts = 20) => {
        for (let attempt = 0; attempt < attempts; attempt += 1) {
            try {
                const res = await fetch(`/api/chat/charge?requestId=${encodeURIComponent(requestId)}`);
                if (res.ok) {
                    const data = await res.json();
                    if (data?.charge?.status === "settled" || data?.charge?.status === "refunded") {
                        return data.charge;
                    }
                }
            } catch {
                // Retry below.
            }

            await new Promise((resolve) => setTimeout(resolve, 400));
        }

        return null;
    }, []);

    useEffect(() => {
        const unresolvedMessages = messages.filter((message) =>
            message.role === "assistant" &&
            message.requestId &&
            !message.billing?.actualCost &&
            !message.billing?.pending
        );

        if (unresolvedMessages.length === 0) return;

        let cancelled = false;

        const reconcileCharges = async () => {
            for (const message of unresolvedMessages) {
                const charge = await fetchChargeStatus(message.requestId, 8);
                if (!charge || cancelled) continue;

                setMessages((current) => current.map((currentMessage) => (
                    currentMessage.requestId === message.requestId
                        ? {
                            ...currentMessage,
                            billing: {
                                actualCost: charge.actualCost,
                                status: charge.status,
                                explanation: charge.metadata?.billingBreakdown?.explanation || null,
                                breakdown: charge.metadata?.billingBreakdown?.items || [],
                            },
                        }
                        : currentMessage
                )));

                if (typeof charge.balanceAfter === "number") {
                    setTokenBalance(charge.balanceAfter);
                }
            }
        };

        reconcileCharges();

        return () => {
            cancelled = true;
        };
    }, [fetchChargeStatus, messages]);

    const send = async (content = inputValue) => {
        const text = content.trim();
        if (!text || isTyping || !user?.id || !hasSourceVideo) return;

        const userMsg = { role: "user", content: text };
        const outgoingMessages = [...messages, userMsg];

        setMessages((current) => [...current, userMsg]);
        setInputValue("");
        setInitialPrompt("");
        setIsTyping(true);
        setChat((current) => current ? {
            ...current,
            message_count: (current.message_count || 0) + 1,
        } : current);

        try {
            const requestId = crypto.randomUUID();
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    messages: outgoingMessages,
                    chatId,
                    requestId,
                    userId: user.id,
                    videoUrl: chat?.video_url || searchParams.get("videoUrl") || null,
                    videoTitle: searchParams.get("videoTitle") || chat?.title || null,
                    type: chat?.video_url || searchParams.get("videoUrl") ? "video" : "general",
                }),
            });

            const nextChatId = res.headers.get("x-chat-id");
            const responseText = await res.text();

            if (!res.ok) {
                let errorMessage = "Something went wrong while generating the response.";

                try {
                    const parsed = JSON.parse(responseText);
                    errorMessage = parsed?.details || parsed?.error || errorMessage;
                } catch {
                    errorMessage = responseText || errorMessage;
                }

                setMessages((current) => [...current, { role: "assistant", content: errorMessage }]);
                return;
            }

            if (nextChatId && chatId === "new") {
                const transitionParams = new URLSearchParams();
                const currentVideoUrl = chat?.video_url || searchParams.get("videoUrl");
                const currentVideoTitle = searchParams.get("videoTitle") || chat?.title;

                if (currentVideoUrl) transitionParams.set("videoUrl", currentVideoUrl);
                if (currentVideoTitle) transitionParams.set("videoTitle", currentVideoTitle);

                router.replace(
                    transitionParams.toString()
                        ? `/content-studio/${nextChatId}?${transitionParams.toString()}`
                        : `/content-studio/${nextChatId}`
                );
            }

            if (responseText.trim()) {
                const assistantMessageId = crypto.randomUUID();
                setMessages((current) => [...current, {
                    id: assistantMessageId,
                    role: "assistant",
                    content: responseText,
                    requestId,
                    billing: {
                        pending: true,
                    },
                }]);
                setChat((current) => current ? {
                    ...current,
                    message_count: (current.message_count || 0) + 1,
                } : current);

                const charge = await fetchChargeStatus(requestId);
                if (charge) {
                    setMessages((current) => current.map((message) => (
                        message.id === assistantMessageId
                            ? {
                                ...message,
                                billing: {
                                    actualCost: charge.actualCost,
                                    status: charge.status,
                                    explanation: charge.metadata?.billingBreakdown?.explanation || null,
                                    breakdown: charge.metadata?.billingBreakdown?.items || [],
                                },
                            }
                            : message
                    )));

                    if (typeof charge.balanceAfter === "number") {
                        setTokenBalance(charge.balanceAfter);
                    } else {
                        refreshTokenBalance();
                    }
                } else {
                    setMessages((current) => current.map((message) => (
                        message.id === assistantMessageId
                            ? {
                                ...message,
                                billing: {
                                    pending: true,
                                },
                            }
                            : message
                    )));
                    refreshTokenBalance();
                }
            }

            fetchHistory();
        } finally {
            setIsTyping(false);
        }
    };

    const workspaceStyle = {
        ...styles.workspace,
        ...(isStackedLayout ? {
            display: "flex",
            flexDirection: "column",
            height: "auto",
            minHeight: "calc(100vh - 112px)",
        } : {
            gridTemplateColumns: `${isVideoPanelCollapsed ? panelWidths.collapsed : panelWidths.left}px minmax(0, 1fr) ${isHistoryPanelCollapsed ? panelWidths.collapsed : panelWidths.right}px`,
        }),
    };

    const renderVideoPanel = () => (
        <aside style={styles.panel}>
            <SidebarHeader
                title="Source Video"
                subtitle={activeVideo ? "Preview and inspect the attached video." : "Add a video to unlock analysis."}
                action={
                    <div style={styles.buttonRow}>
                        <span style={styles.keyboardHint}></span>
                        <CollapseToggle
                            collapsed={false}
                            label="source"
                            onClick={() => setIsVideoPanelCollapsed(true)}
                            icon="fa-solid fa-chevron-left"
                            shortcut="["
                        />
                    </div>
                }
            />

            <div style={styles.panelSectionLabel}>Preview</div>
            {activeVideo ? (
                <div style={styles.videoCard}>
                    <VideoPlayer video={activeVideo} />
                </div>
            ) : (
                <div style={{ ...styles.mutedBox, ...styles.mutedBoxHighlighted }}>
                    <button
                        type="button"
                        onClick={openVideoPicker}
                        style={{ ...styles.pickerTrigger, ...styles.pickerTriggerHighlighted }}
                    >
                        Attach a source video to analyze hooks, structure, and repurposing angles.
                    </button>
                </div>
            )}

            <div style={{ ...styles.panelSectionLabel, marginTop: tokens.spacing[4] }}>
                Video Intelligence
            </div>
            <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
                {activeVideo ? (
                    <BlueprintAccordion videoUrl={activeVideo.url} />
                ) : (
                    <div style={styles.helperCard}>
                        <div style={styles.helperTitle}>Analysis unlocks here</div>
                        <div style={styles.helperText}>
                            Once a video is attached, this panel will surface blueprint and structural breakdown data.
                        </div>
                    </div>
                )}
            </div>
        </aside>
    );

    const renderHistoryPanel = () => (
        <aside style={styles.panel}>
            <SidebarHeader
                title="Session History"
                subtitle="Jump across saved content studio conversations."
                action={
                    <div style={styles.buttonRow}>
                        <span style={styles.keyboardHint}></span>
                        <CollapseToggle
                            collapsed={false}
                            label="history"
                            onClick={() => setIsHistoryPanelCollapsed(true)}
                            icon="fa-solid fa-chevron-right"
                            shortcut="]"
                        />
                    </div>
                }
            />

            <div style={styles.buttonRow}>
                <Button
                    variant="secondary"
                    fullWidth
                    onClick={() => router.push("/content-studio/new")}
                >
                    New Session
                </Button>
            </div>

            <div style={{ ...styles.panelSectionLabel, marginTop: tokens.spacing[4] }}>
                Recent Sessions
            </div>

            <div style={styles.list}>
                {history.length > 0 ? history.map((item) => (
                    <div
                        key={item.id}
                        style={{
                            ...styles.historyItem,
                            background: item.id === chatId ? tokens.colors.primary[50] : tokens.colors.background,
                            borderColor: item.id === chatId ? tokens.colors.primary[100] : tokens.colors.gray[200],
                        }}
                        onClick={() => router.push(`/content-studio/${item.id}`)}
                        onMouseEnter={(event) => {
                            event.currentTarget.style.transform = "translateY(-1px)";
                            event.currentTarget.style.boxShadow = tokens.shadows.md;
                        }}
                        onMouseLeave={(event) => {
                            event.currentTarget.style.transform = "none";
                            event.currentTarget.style.boxShadow = "none";
                        }}
                    >
                        <div style={styles.historyRow}>
                            <div style={styles.historyText}>
                                <div style={styles.historyTitle}>{item.title || "Untitled session"}</div>
                                <div style={styles.historyMeta}>
                                    Updated {formatDistanceToNow(new Date(item.updated_at))} ago
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    softDeleteChat(item.id);
                                }}
                                style={styles.panelIconButton}
                                title="Delete chat"
                                aria-label="Delete chat"
                            >
                                <i className="fa-regular fa-trash-can" />
                            </button>
                        </div>
                    </div>
                )) : (
                    <div style={styles.mutedBox}>
                        No previous sessions yet.
                    </div>
                )}
            </div>
        </aside>
    );

    return (
        <Layout>
            <div style={styles.shell}>
                <div style={workspaceStyle}>
                    {isVideoPanelCollapsed
                        ? <CollapsedSidebar icon="fa-solid fa-clapperboard" title="Open source video panel" shortcut="[" stacked={isStackedLayout} onExpand={() => setIsVideoPanelCollapsed(false)} />
                        : renderVideoPanel()}

                    <main style={styles.chatPanel}>
                        <div style={styles.chatHeader}>
                            <div style={styles.chatTitleBlock}>
                                <div style={styles.chatTitle}>
                                    {chat?.title || "Content Studio"}
                                </div>
                                <div style={styles.chatSubtitle}>
                                    Build analysis, remixes, and creative direction from a single workspace.
                                </div>
                            </div>
                            <div style={styles.chatStatus}>
                                {hasInitialGoal
                                    ? `${chat?.message_count || messages.length} messages`
                                    : "Ready to start"}
                            </div>
                            <div style={styles.chatHeaderActions}>
                                {typeof tokenBalance === "number" && (
                                    <div style={styles.creditPill}>
                                        <i className="fa-solid fa-coins" />
                                        {tokenBalance} credits left
                                    </div>
                                )}
                                {chatId !== "new" && (
                                    <button
                                        type="button"
                                        onClick={() => softDeleteChat(chatId)}
                                        style={styles.iconButton}
                                        title="Delete chat"
                                        aria-label="Delete chat"
                                    >
                                        <i className="fa-regular fa-trash-can" />
                                    </button>
                                )}
                            </div>
                        </div>

                        <div style={styles.chatScroll} ref={chatScrollRef}>
                            <div style={styles.chatContent}>
                                {hasOlderMessages && (
                                    <div style={styles.loadOlderRow}>
                                        <button
                                            type="button"
                                            onClick={loadOlderMessages}
                                            disabled={isLoadingOlderMessages}
                                            style={{
                                                ...styles.loadOlderButton,
                                                opacity: isLoadingOlderMessages ? 0.7 : 1,
                                                cursor: isLoadingOlderMessages ? "wait" : "pointer",
                                            }}
                                        >
                                            {isLoadingOlderMessages ? "Loading older messages..." : "Load older messages"}
                                        </button>
                                    </div>
                                )}
                                {hasSourceVideo && isWhisperPreviewEligible && (
                                    <WhisperAnalysisAccordion
                                        loading={isWhisperAnalysisLoading}
                                        analysis={whisperAnalysis}
                                    />
                                )}
                                {messages.length === 0 && (
                                    <Card padding="lg" className="">
                                        <div style={styles.emptyState}>
                                            <div style={styles.emptyTitle}>What should this studio help you produce?</div>
                                            <div style={styles.emptyDescription}>
                                                Start with a focused goal like hook analysis, script breakdown, title generation, or platform-specific repurposing.
                                            </div>
                                            {!hasSourceVideo && (
                                                <div style={styles.lockHint}>
                                                    <i className="fa-solid fa-arrow-left" />
                                                    Attach a source video first.
                                                </div>
                                            )}
                                            <div title={!hasSourceVideo ? "Attach a source video first to unlock this prompt." : undefined}>
                                                <textarea
                                                    value={initialPrompt}
                                                    onChange={(event) => setInitialPrompt(event.target.value)}
                                                    placeholder={hasSourceVideo
                                                        ? "Analyze the hook, summarize the structure, extract viral angles, and propose 3 remixes for Shorts."
                                                        : "Select a source video first to unlock the studio prompt."}
                                                    style={{
                                                        ...styles.textarea,
                                                        background: hasSourceVideo ? tokens.colors.background : tokens.colors.gray[100],
                                                        color: hasSourceVideo ? tokens.colors.text.primary : tokens.colors.text.tertiary,
                                                        cursor: hasSourceVideo ? "text" : "not-allowed",
                                                    }}
                                                    disabled={!hasSourceVideo}
                                                    onFocus={handlePromptFocus}
                                                    onBlur={handlePromptBlur}
                                                    onKeyDown={(event) => {
                                                        if (
                                                            event.key === "Enter" &&
                                                            !isNewLineShortcut(event)
                                                        ) {
                                                            event.preventDefault();
                                                            send(initialPrompt);
                                                        }
                                                    }}
                                                />
                                            </div>
                                            <div style={{ ...styles.buttonRow, marginTop: tokens.spacing[4] }}>
                                                <Button
                                                    onClick={() => send(initialPrompt)}
                                                    disabled={!hasSourceVideo || !initialPrompt.trim() || isTyping}
                                                >
                                                    Start Analysis
                                                </Button>
                                                <div style={styles.composerHint}>
                                                    {hasSourceVideo
                                                        ? "The first prompt sets the direction for the session."
                                                        : "Attach a source video to enable the studio prompt."}
                                                </div>
                                            </div>
                                        </div>
                                    </Card>
                                )}

                                {messages.map((msg, index) => {
                                    const isUser = msg.role === "user";

                                    return (
                                        <div
                                            key={msg.id || msg.requestId || `${msg.role}-${index}`}
                                            style={{
                                                ...styles.messageRow,
                                                justifyContent: isUser ? "flex-end" : "flex-start",
                                            }}
                                        >
                                            <div style={styles.messageStack}>
                                                <div
                                                    style={{
                                                        ...styles.messageBubbleBase,
                                                        ...(isUser ? styles.userBubble : styles.assistantBubble),
                                                    }}
                                                >
                                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                        {msg.content}
                                                    </ReactMarkdown>
                                                </div>
                                                {!isUser && msg.billing?.pending && (
                                                    <div style={styles.messageChargePending}>
                                                        Updating credits...
                                                    </div>
                                                )}
                                                {!isUser && !msg.billing?.pending && msg.billing?.actualCost > 0 && (
                                                    <>
                                                        <div style={styles.messageCharge}>
                                                            <span>{msg.billing.actualCost} credits consumed</span>
                                                            {Array.isArray(msg.billing.breakdown) && msg.billing.breakdown.length > 0 && (
                                                                <button
                                                                    type="button"
                                                                    style={styles.chargeToggle}
                                                                    aria-label="Show credit breakdown"
                                                                    onClick={() => setExpandedChargeMessageId((current) => current === msg.id ? null : msg.id)}
                                                                >
                                                                    <i className="fa-solid fa-info" />
                                                                </button>
                                                            )}
                                                        </div>
                                                        {expandedChargeMessageId === msg.id && Array.isArray(msg.billing.breakdown) && msg.billing.breakdown.length > 0 && (
                                                            <div style={styles.chargeBreakdown}>
                                                                {msg.billing.breakdown.map((item) => `${item.label}: ${item.cost}`).join(" • ")}
                                                            </div>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}

                                {isTyping && (
                                    <div style={styles.messageRow}>
                                        <div
                                            style={{
                                                ...styles.messageBubbleBase,
                                                ...styles.assistantBubble,
                                                color: tokens.colors.text.secondary,
                                            }}
                                        >
                                            Thinking...
                                        </div>
                                    </div>
                                )}

                                <div ref={endRef} />
                            </div>
                        </div>

                        <div style={styles.composer}>
                            <div style={styles.composerInner}>
                                <div style={styles.composerBox}>
                                    <textarea
                                        value={hasInitialGoal ? inputValue : ""}
                                        disabled={!hasInitialGoal || !hasSourceVideo}
                                        onChange={(event) => setInputValue(event.target.value)}
                                        placeholder={hasInitialGoal
                                            ? hasSourceVideo
                                                ? "Ask for deeper analysis, platform remixes, hooks, scripts, or titles."
                                                : "Attach a source video to unlock chat."
                                            : "Start the analysis first to unlock chat."}
                                        style={styles.inlineTextarea}
                                        rows={1}
                                        onKeyDown={(event) => {
                                            if (event.key === "Enter" && !isNewLineShortcut(event)) {
                                                event.preventDefault();
                                                send();
                                            }
                                        }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => send()}
                                        disabled={!inputValue.trim() || !hasInitialGoal || !hasSourceVideo || isTyping}
                                        style={{
                                            ...styles.iconButton,
                                            opacity: !inputValue.trim() || !hasInitialGoal || !hasSourceVideo || isTyping ? 0.5 : 1,
                                            cursor: !inputValue.trim() || !hasInitialGoal || !hasSourceVideo || isTyping ? "not-allowed" : "pointer",
                                        }}
                                        title="Send message"
                                        aria-label="Send message"
                                    >
                                        <i className="fa-solid fa-paper-plane" />
                                    </button>
                                </div>
                                <div style={styles.composerHint}>
                                    Press Enter to send. Use Shift + Enter for a new line. Use `[` for the left panel and `]` for the right panel.
                                </div>
                            </div>
                        </div>
                    </main>

                    {isHistoryPanelCollapsed
                        ? <CollapsedSidebar icon="fa-regular fa-comments" title="Open session history panel" shortcut="]" stacked={isStackedLayout} onExpand={() => setIsHistoryPanelCollapsed(false)} />
                        : renderHistoryPanel()}
                </div>
            </div>
            <Modal
                isOpen={showVideoPicker}
                onClose={() => setShowVideoPicker(false)}
                title="Attach Source Video"
                size="xl"
                contentStyle={{ overflowY: "hidden" }}
            >
                <div style={styles.pickerToolbar}>
                    <div style={styles.composerHint}>
                        Pick a video to attach it to this studio session. Filtering by channel keeps the current list visible while loading the next result set.
                    </div>
                    <div style={styles.pickerChannelList} onWheel={handleChannelStripWheel}>
                        <button
                            type="button"
                            onClick={() => setVideoPickerChannel("")}
                            style={{
                                ...styles.pickerChannelCard,
                                ...styles.pickerAllChannelsCard,
                                borderColor: !videoPickerChannel ? tokens.colors.primary[200] : tokens.colors.gray[200],
                                background: !videoPickerChannel ? tokens.colors.primary[50] : tokens.colors.background,
                            }}
                        >
                            <div style={styles.pickerChannelText}>
                                <div style={styles.pickerChannelName}>All channels</div>
                                <div style={styles.pickerChannelHandle}>Browse every available source</div>
                            </div>
                        </button>
                        {creatorOptions.map((creator) => {
                            const isActive = String(videoPickerChannel) === String(creator.id);

                            return (
                                <button
                                    key={creator.id}
                                    type="button"
                                    onClick={() => setVideoPickerChannel(String(creator.id))}
                                    style={{
                                        ...styles.pickerChannelCard,
                                        borderColor: isActive ? tokens.colors.primary[200] : tokens.colors.gray[200],
                                        background: isActive ? tokens.colors.primary[50] : tokens.colors.background,
                                    }}
                                >
                                    <div style={styles.pickerChannelAvatarWrap}>
                                        <img
                                            src={getCreatorAvatarUrl(creator)}
                                            alt={creator.name || creator.handle || "Creator"}
                                            style={styles.pickerChannelAvatar}
                                            referrerPolicy="no-referrer"
                                        />
                                        <div style={styles.pickerChannelPlatformBadge}>
                                            <i
                                                className={getPlatformIconClass(creator.platform)}
                                                style={{ color: creator.platform === "youtube" ? "#ef4444" : "#374151" }}
                                            />
                                        </div>
                                    </div>
                                    <div style={styles.pickerChannelText}>
                                        <div style={styles.pickerChannelName}>
                                            {creator.name || creator.handle || creator.id}
                                        </div>
                                        <div style={styles.pickerChannelHandle}>
                                            {creator.handle ? `@${String(creator.handle).replace(/^@/, "")}` : creator.platform}
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
                <div style={styles.pickerScrollArea} onScroll={handleVideoPickerScroll}>
                    {videoPickerLoading && !videoPickerItems.length ? (
                        <div style={styles.mutedBox}>
                            Loading your videos...
                        </div>
                    ) : (
                        <div style={{ position: "relative" }}>
                            <div style={styles.pickerGrid}>
                                {videoPickerItems.map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => attachVideoToSession(item)}
                                        style={styles.pickerCard}
                                    >
                                        {item.thumbnail_url ? (
                                            <img
                                                src={item.thumbnail_url}
                                                alt={item.title || "Video thumbnail"}
                                                style={styles.pickerThumb}
                                            />
                                        ) : (
                                            <div style={{ ...styles.pickerThumb, display: "flex", alignItems: "center", justifyContent: "center" }}>
                                                <i className="fa-solid fa-film" style={{ fontSize: tokens.typography.fontSize.xl, color: tokens.colors.text.tertiary }} />
                                            </div>
                                        )}
                                        <div style={styles.pickerBody}>
                                            <div style={styles.pickerTitle}>{item.title || "Untitled video"}</div>
                                            <div style={styles.pickerMeta}>
                                                {item.platform}
                                                {item.creator?.name ? ` • ${item.creator.name}` : ""}
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                            {videoPickerLoading && (
                                <div style={{
                                    position: "sticky",
                                    top: 0,
                                    display: "flex",
                                    justifyContent: "flex-end",
                                    pointerEvents: "none",
                                    marginBottom: tokens.spacing[3],
                                }}>
                                    <div style={{
                                        padding: `${tokens.spacing[1]} ${tokens.spacing[3]}`,
                                        borderRadius: tokens.borderRadius.full,
                                        background: "rgba(255,255,255,0.92)",
                                        border: `1px solid ${tokens.colors.gray[200]}`,
                                        boxShadow: tokens.shadows.sm,
                                        fontSize: tokens.typography.fontSize.xs,
                                        color: tokens.colors.text.secondary,
                                    }}>
                                        Updating {videoPickerLabel}...
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {!videoPickerItems.length && !videoPickerLoading && (
                        <div style={{ ...styles.mutedBox, marginTop: tokens.spacing[4] }}>
                            No analyzed videos available to attach yet.
                        </div>
                    )}

                    {videoPickerLoading && videoPickerItems.length > 0 && (
                        <div style={{ ...styles.composerHint, textAlign: "center", marginTop: tokens.spacing[4] }}>
                            Loading more videos...
                        </div>
                    )}

                    {!videoPickerCursor && videoPickerItems.length > 0 && (
                        <div style={{ ...styles.composerHint, textAlign: "center", marginTop: tokens.spacing[4] }}>
                            You’ve reached the end of your videos.
                        </div>
                    )}
                </div>
                <div style={{ ...styles.composerHint, marginTop: tokens.spacing[4] }}>
                    Scroll to load more. Use the channel filter to narrow the list before attaching.
                </div>
            </Modal>
        </Layout>
    );
}
