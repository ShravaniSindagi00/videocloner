'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Layout from '@/components/Layout';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import BlueprintAccordion from '@/components/chat/BlueprintAccordion';
import { extractVideoMeta } from '@/utils/extractVideoMeta';

const styles = {
  page: {
    display: 'flex',
    flexDirection: 'column',
    height: 'calc(100vh - 2rem)',
    background: '#fff',
    position: 'relative',
  },
  scrollArea: {
    flex: 1,
    overflowY: 'auto',
    padding: '24px 16px',
    paddingBottom: 160,
  },
  messageRowUser: {
    display: 'flex',
    justifyContent: 'flex-end',
    padding: '8px',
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
    maxWidth: 1100,
  },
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
};

export default function NewChatPage() {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const [entrySuggestions, setEntrySuggestions] = useState([]);
  const [contextualSuggestions, setContextualSuggestions] = useState({});

  const endRef = useRef(null);
  const textareaRef = useRef(null);

  const extractYoutubeVideoId = text => {
    const regex =
      /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const match = text.match(regex);
    return match ? match[1] : null;
  };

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

  /* ---------------- Entry Suggestions ---------------- */

  useEffect(() => {
    if (messages.length !== 0) return;

    fetchSuggestions({ mode: 'entry' }).then(setEntrySuggestions);
  }, [messages.length]);

  /* ---------------- Chat Logic ---------------- */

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
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: buildChatPayload(nextMessages),
        }),
      });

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

      // Fetch contextual suggestions AFTER assistant completes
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
    } catch {
      setMessages(prev =>
        prev.map(m =>
          m.id === assistantId
            ? {
                ...m,
                content: 'Something went wrong.',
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
    const userMessage = {
      id: Date.now(),
      role: 'user',
      content,
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInputValue('');

    if (videoMeta) {
      const accordionId = Date.now() + 1;
      const assistantId = Date.now() + 2;

      setMessages(prev => [
        ...prev,
        {
          id: accordionId,
          role: 'assistant',
          content: (
            <BlueprintAccordion
              videoUrl={videoMeta.url}
            />
          ),
        },
      ]);

      startChat({
        nextMessages,
        assistantId,
      });

      return;
    }

    startChat({
      nextMessages,
      assistantId: Date.now() + 3,
    });
  };

  /* ---------------- Render ---------------- */

  return (
    <Layout>
      <div style={styles.page}>
        <div style={styles.scrollArea}>
          {messages.length === 0 && entrySuggestions.length > 0 && (
            <div style={{ maxWidth: 720, margin: '40px auto' }}>
              <div style={{ marginBottom: 12, color: '#6b7280' }}>
                Try asking
              </div>

              {entrySuggestions.map(text => (
                <div
                  key={text}
                  onClick={() => send(text)}
                  style={{
                    padding: '14px 16px',
                    border: '1px solid #e5e7eb',
                    borderRadius: 12,
                    marginBottom: 8,
                    cursor: 'pointer',
                    background: '#fafafa',
                  }}
                >
                  {text}
                </div>
              ))}
            </div>
          )}

          <AnimatePresence>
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
                    {typeof m.content === 'string' ? (
                      <>
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {m.content}
                        </ReactMarkdown>

                        {!m.isStreaming &&
                          contextualSuggestions[m.id]?.length > 0 && (
                            <div style={{ marginTop: 16 }}>
                              <div
                                style={{
                                  fontSize: 13,
                                  color: '#6b7280',
                                  marginBottom: 8,
                                }}
                              >
                                Suggestions
                              </div>

                              {contextualSuggestions[m.id].map(s => (
                                <button
                                  key={s}
                                  onClick={() => setInputValue(s)}
                                  style={{
                                    marginRight: 8,
                                    marginBottom: 8,
                                    padding: '8px 12px',
                                    borderRadius: 999,
                                    border: '1px solid #e5e7eb',
                                    background: '#fff',
                                    cursor: 'pointer',
                                    fontSize: 14,
                                  }}
                                >
                                  {s}
                                </button>
                              ))}
                            </div>
                          )}
                      </>
                    ) : (
                      m.content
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
    </Layout>
  );
}
