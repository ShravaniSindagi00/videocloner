'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Layout from '@/components/Layout';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import BlueprintStudio from '@/components/BlueprintStudio';

const SUGGESTIONS = [
  {
    icon: 'fa-pen-nib',
    label: 'Write a creative story',
    prompt:
      'Write a creative story about a time traveler who gets stuck in 2024.',
  },
  {
    icon: 'fa-lightbulb',
    label: 'Brainstorm video ideas',
    prompt: 'Give me 5 viral video ideas for a tech channel covering AI tools.',
  },
];

const styles = {
  page: {
    display: 'flex',
    flexDirection: 'column',
    height: 'calc(100vh - 2rem)',
    maxWidth: '100%',
    margin: '0 auto',
    background: '#fff',
    position: 'relative',
  },
  scrollArea: {
    flex: 1,
    overflowY: 'auto',
    padding: '24px 16px',
    paddingBottom: 160, // ⬅️ KEY FIX
  },
  empty: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    textAlign: 'center',
    gap: 48,
  },
  heroIcon: {
    width: 80,
    height: 80,
    borderRadius: 16,
    background: 'linear-gradient(135deg,#6366f1,#a855f7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 15px 30px rgba(0,0,0,.15)',
  },
  title: {
    fontSize: 36,
    fontWeight: 700,
    color: '#111827',
  },
  suggestions: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))',
    gap: 16,
    maxWidth: 720,
    width: '100%',
  },
  suggestionBtn: {
    padding: 16,
    borderRadius: 12,
    border: '1px solid #e5e7eb',
    background: '#fff',
    textAlign: 'left',
    cursor: 'pointer',
    boxShadow: '0 1px 3px rgba(0,0,0,.1)',
  },
  messageRowUser: {
    display: 'flex',
    justifyContent: 'flex-end',
    padding: '0 8px',
  },

  messageRowAssistant: {
    display: 'flex',
    justifyContent: 'flex-start',
    padding: '0 8px',
  },
  bubbleUser: {
    background: '#4f46e5',
    color: '#fff',
    padding: '14px 20px',
    borderRadius: 16,
    borderBottomRightRadius: 4,
    lineHeight: 1.6,
    maxWidth: '75%',
    wordBreak: 'break-word',
  },

  bubbleAssistant: {
    background: '#fff',
    color: '#1f2937',
    padding: '14px 20px',
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    border: '1px solid rgba(0,0,0,.05)',
    lineHeight: 1.6,
    maxWidth: '85%',
    wordBreak: 'break-word',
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
    boxShadow: '0 20px 30px rgba(0,0,0,.12)',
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
  sendActive: {
    background: '#4f46e5',
    color: '#fff',
    padding: 12,
    borderRadius: 12,
    cursor: 'pointer',
  },
  sendDisabled: {
    background: '#f3f4f6',
    color: '#cbd5e1',
    padding: 12,
    borderRadius: 12,
    cursor: 'not-allowed',
  },
};

export default function NewChatPage() {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [videoTranscript, setVideoTranscript] = useState('');
  const endRef = useRef(null);
  const textareaRef = useRef(null);

  const [mode, setMode] = useState('chat'); // 'chat' | 'blueprint'

  const [pendingVideoId, setPendingVideoId] = useState(null);
  const [blueprintResult, setBlueprintResult] = useState(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = 'auto';
    textareaRef.current.style.height =
      Math.min(textareaRef.current.scrollHeight, 200) + 'px';
  }, [inputValue]);

  const extractYoutubeVideoId = text => {
    const regex =
      /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const match = text.match(regex);
    return match ? match[1] : null;
  };

  const handleYoutubeVideo = async videoId => {
    try {
      const response = await fetch('/api/social/transcript', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ videoId, platform: 'youtube' }),
      });

      if (response.ok) {
        const data = await response.json();
        setVideoTranscript(data);
        return data.transcript;
      }
    } catch (error) {
      console.error('Error fetching YouTube transcript:', error);
    }
  };

  const send = async (content, options = {}) => {
    const { forceChat = false } = options;
    if (!content.trim()) return;

    const videoId = extractYoutubeVideoId(content);

    if (videoId && !forceChat) {
      setPendingVideoId(videoId);
      setMode('blueprint');
      setInputValue('');
      return;
    }

    const userMsg = { id: Date.now(), role: 'user', content };
    setMessages(p => [...p, userMsg]);
    setInputValue('');
    setIsTyping(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, { role: 'user', content }],
          videoId,
        }),
      });

      if (!response.ok) throw new Error('Server error');

      const assistantId = Date.now() + 1;
      setMessages(p => [
        ...p,
        {
          id: assistantId,
          role: 'assistant',
          content: '',
          isStreaming: true,
        },
      ]);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        assistantContent += decoder.decode(value, { stream: true });
        setMessages(p =>
          p.map(m =>
            m.id === assistantId ? { ...m, content: assistantContent } : m
          )
        );
      }

      setMessages(p =>
        p.map(m => (m.id === assistantId ? { ...m, isStreaming: false } : m))
      );
    } catch (error) {
      setMessages(p => [
        ...p,
        {
          id: Date.now() + 2,
          role: 'assistant',
          content: 'Something went wrong on my end. Please try again.',
          isStreaming: false,
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  console.log({ messages });

  return (
    <Layout>
      <div style={styles.page}>
        {mode === 'blueprint' && (
          <div style={{ padding: 24 }}>
            <BlueprintStudio
              initialVideoUrl={`https://www.youtube.com/watch?v=${pendingVideoId}`}
              onAnalysisComplete={result => {
                setBlueprintResult(result);
              }}
            />

            {/* Proceed Button */}
            {blueprintResult && (
              <div style={{ textAlign: 'center', marginTop: 24 }}>
                <button
                  onClick={() => {
                    setMode('chat');
                    send(`https://www.youtube.com/watch?v=${pendingVideoId}`, {
                      forceChat: true,
                    });
                  }}
                  style={{
                    background: 'linear-gradient(90deg,#6366f1,#a855f7)',
                    color: '#fff',
                    padding: '14px 28px',
                    borderRadius: 12,
                    fontWeight: 600,
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  🚀 Proceed to Chat
                </button>
              </div>
            )}
          </div>
        )}
        {mode === 'chat' && (
          <>
            <div style={styles.scrollArea}>
              {messages.length === 0 ? (
                <div style={styles.empty}>
                  <div>
                    <div style={styles.heroIcon}>
                      <i
                        className='fa-solid fa-sparkles'
                        style={{ color: '#fff', fontSize: 28 }}
                      />
                    </div>
                    <h1 style={styles.title}>How can I help you today?</h1>
                  </div>

                  <div style={styles.suggestions}>
                    {SUGGESTIONS.map((s, i) => (
                      <button
                        key={i}
                        style={styles.suggestionBtn}
                        onClick={() => send(s.prompt)}
                      >
                        <strong>{s.label}</strong>
                        <p style={{ fontSize: 12, color: '#6b7280' }}>
                          {s.prompt}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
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
                      <div
                        style={
                          m.role === 'user'
                            ? styles.bubbleUser
                            : styles.bubbleAssistant
                        }
                      >
                        <span>
                          {m.role === 'assistant' ? (
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={{
                                p: ({ children }) => (
                                  <p style={{ margin: '0 0 8px' }}>
                                    {children}
                                  </p>
                                ),
                                li: ({ children }) => (
                                  <li style={{ marginBottom: 6 }}>
                                    {children}
                                  </li>
                                ),
                                strong: ({ children }) => (
                                  <strong style={{ fontWeight: 600 }}>
                                    {children}
                                  </strong>
                                ),
                              }}
                            >
                              {m.content}
                            </ReactMarkdown>
                          ) : (
                            <span>{m.content}</span>
                          )}
                        </span>
                        {m.isStreaming && (
                          <span style={{ marginLeft: 4, opacity: 0.6 }}>▍</span>
                        )}
                      </div>
                    </motion.div>
                  ))}
                  <div ref={endRef} />
                </AnimatePresence>
              )}
            </div>

            <div style={styles.inputWrap}>
              <div style={styles.inputBox}>
                <textarea
                  ref={textareaRef}
                  value={inputValue}
                  onChange={e => setInputValue(e.target.value)}
                  onKeyDown={e =>
                    e.key === 'Enter' &&
                    !e.shiftKey &&
                    (e.preventDefault(), send(inputValue))
                  }
                  placeholder='Message AI...'
                  style={styles.textarea}
                />
                <button
                  onClick={() => send(inputValue)}
                  disabled={!inputValue.trim() || isTyping}
                  style={
                    inputValue.trim() && !isTyping
                      ? styles.sendActive
                      : styles.sendDisabled
                  }
                >
                  <i className='fa-solid fa-arrow-up' />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
