'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Layout from '@/components/Layout';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import BlueprintAccordion from '@/components/chat/BlueprintAccordion';
import { extractVideoMeta } from '@/utils/extractVideoMeta';
import VideoPlayer from './VideoPlayer';

/* ---------------- Styles ---------------- */

const styles = {
  page: {
    display: 'flex',
    height: 'calc(100vh - 2rem)',
    background: '#fff',
    position: 'relative',
  },

  /* Layout */
  videoPane: {
    width: '32%',
    minWidth: 360,
    borderRight: '1px solid #e5e7eb',
    padding: 16,
    background: '#fafafa',
    position: 'sticky',
    top: 0,
    height: '100%',
    overflowY: 'auto',
  },

  chatPane: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
  },

  scrollArea: {
    flex: 1,
    overflowY: 'auto',
    padding: '24px 16px',
    paddingBottom: 160,
  },

  /* Messages */
  messageRowUser: {
    display: 'flex',
    justifyContent: 'flex-end',
    padding: 8,
  },

  bubbleUser: {
    background: '#4f46e5',
    color: '#fff',
    padding: '14px 20px',
    borderRadius: 16,
    borderBottomRightRadius: 4,
    maxWidth: '70%',
    lineHeight: 1.6,
  },

  messageRowAssistant: {
    display: 'flex',
    justifyContent: 'center',
    padding: '24px 0',
  },

  assistantContainer: {
    width: '100%',
    maxWidth: 900,
  },

  /* Input */
  inputWrap: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: '48px 16px 32px',
    background:
      'linear-gradient(to top,#fff 85%,rgba(255,255,255,.85),transparent)',
  },

  inputBox: {
    maxWidth: 720,
    margin: '0 auto',
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: 24,
    padding: 8,
    display: 'flex',
    alignItems: 'flex-end',
  },

  textarea: {
    flex: 1,
    border: 'none',
    outline: 'none',
    resize: 'none',
    padding: 12,
    fontSize: 15,
    maxHeight: 200,
  },

  /* Suggestions */
  entryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))',
    gap: 12,
  },

  entryCard: {
    padding: 16,
    borderRadius: 14,
    border: '1px solid #e5e7eb',
    background: '#fafafa',
    cursor: 'pointer',
    transition: 'all .2s',
  },

  suggestionPill: {
    padding: '8px 14px',
    borderRadius: 999,
    border: '1px solid #e5e7eb',
    background: '#fff',
    cursor: 'pointer',
    fontSize: 14,
    marginRight: 8,
    marginBottom: 8,
  },
};

/* ---------------- Component ---------------- */

export default function NewChatPage() {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const [activeVideo, setActiveVideo] = useState(null);

  const [entrySuggestions, setEntrySuggestions] = useState([]);
  const [contextualSuggestions, setContextualSuggestions] = useState({});

  const endRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = 'auto';
    textareaRef.current.style.height =
      Math.min(textareaRef.current.scrollHeight, 200) + 'px';
  }, [inputValue]);

  /* ---------------- Suggestions API ---------------- */

  const fetchSuggestions = async payload => {
    try {
      const res = await fetch('/api/chat-suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return [];
      const data = await res.json();
      return data.suggestions || [];
    } catch {
      return [];
    }
  };

  useEffect(() => {
    if (messages.length !== 0) return;
    fetchSuggestions({ mode: 'entry' }).then(setEntrySuggestions);
  }, [messages.length]);

  /* ---------------- Chat ---------------- */

  const buildChatPayload = messages =>
    messages
      .filter(m => typeof m.content === 'string')
      .map(m => ({ role: m.role, content: m.content }));

  const startChat = async ({ nextMessages, assistantId }) => {
    setIsTyping(true);

    setMessages(prev => [
      ...prev,
      { id: assistantId, role: 'assistant', content: '', isStreaming: true },
    ]);

    try {
      const requestId = crypto.randomUUID();
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestId,
          messages: buildChatPayload(nextMessages),
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Chat request failed');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        assistantContent += decoder.decode(value, { stream: true });

        setMessages(prev =>
          prev.map(m =>
            m.id === assistantId ? { ...m, content: assistantContent } : m
          )
        );
      }

      setMessages(prev =>
        prev.map(m => (m.id === assistantId ? { ...m, isStreaming: false } : m))
      );

      const suggestions = await fetchSuggestions({
        mode: 'contextual',
        messages: buildChatPayload([
          ...nextMessages,
          { role: 'assistant', content: assistantContent },
        ]),
      });

      setContextualSuggestions(prev => ({
        ...prev,
        [assistantId]: suggestions,
      }));
    } catch (error) {
      setMessages(prev =>
        prev.map(m =>
          m.id === assistantId
            ? {
                ...m,
                content: error?.message || 'Something went wrong.',
                isStreaming: false,
              }
            : m
        )
      );
    } finally {
      setIsTyping(false);
    }
  };

  const send = async content => {
    if (!content.trim()) return;

    const videoMeta = extractVideoMeta(content);
    if (videoMeta) {
      setActiveVideo(videoMeta);
    }

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content,
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInputValue('');

    startChat({
      nextMessages,
      assistantId: Date.now() + 1,
    });
  };

  /* ---------------- Render ---------------- */

  return (
    <Layout>
      <div style={styles.page}>
        {activeVideo && (
          <div style={styles.videoPane}>
            <VideoPlayer video={activeVideo} />
          </div>
        )}

        <div style={styles.chatPane}>
          <div style={styles.scrollArea}>
            {messages.length === 0 && entrySuggestions.length > 0 && (
              <div style={{ maxWidth: 900, margin: '80px auto' }}>
                <h3 style={{ marginBottom: 16, color: '#374151' }}>
                  Get started
                </h3>

                <div style={styles.entryGrid}>
                  {entrySuggestions.map(text => (
                    <div
                      key={text}
                      style={styles.entryCard}
                      onClick={() => send(text)}
                    >
                      <strong>{text}</strong>
                      <div
                        style={{ fontSize: 13, color: '#6b7280', marginTop: 6 }}
                      >
                        Try this idea
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <AnimatePresence>
              {activeVideo && (
                <div>
                  <BlueprintAccordion videoUrl={activeVideo.url} />
                </div>
              )}
              {messages.map(m => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={
                    m.role === 'user'
                      ? styles.messageRowUser
                      : styles.messageRowAssistant
                  }
                >
                  {m.role === 'user' && (
                    <div style={styles.bubbleUser}>
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {m.content}
                      </ReactMarkdown>
                    </div>
                  )}

                  {m.role === 'assistant' && (
                    <div style={styles.assistantContainer}>
                      {m.isStreaming && !m.content && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', color: '#6b7280' }}>
                           <div className="skeleton-pulse" style={{ width: 24, height: 24, borderRadius: '50%', background: '#f1f5f9' }} />
                           <span style={{ fontSize: 14 }}>Thinking...</span>
                        </div>
                      )}
                      
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {m.content}
                      </ReactMarkdown>

                      {!m.isStreaming &&
                        contextualSuggestions[m.id]?.length > 0 && (
                          <div style={{ marginTop: 20 }}>
                            <div
                              style={{
                                fontSize: 13,
                                color: '#6b7280',
                                marginBottom: 10,
                              }}
                            >
                              Continue with
                            </div>

                            {contextualSuggestions[m.id].map(s => (
                              <button
                                key={s}
                                style={styles.suggestionPill}
                                onClick={() => setInputValue(s)}
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        )}
                    </div>
                  )}
                </motion.div>
              ))}
              <div ref={endRef} />
            </AnimatePresence>
          </div>

          <div style={styles.inputWrap}>
            <div style={styles.inputBox}>
              <textarea
                ref={textareaRef}
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send(inputValue);
                  }
                }}
                placeholder='Message AI...'
                style={styles.textarea}
              />
              <button
                onClick={() => send(inputValue)}
                disabled={!inputValue.trim() || isTyping}
              >
                ↑
              </button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
