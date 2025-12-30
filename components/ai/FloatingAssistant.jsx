'use client';

import { useState, useRef, useEffect } from 'react';

export default function FloatingAssistant({ context }) {
    const [expanded, setExpanded] = useState(false);
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(scrollToBottom, [messages]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!input.trim()) return;

        if (!expanded) setExpanded(true);

        const userMsg = { role: 'user', text: input };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setLoading(true);

        try {
            const res = await fetch('/api/ai/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: userMsg.text, context })
            });
            const data = await res.json();

            setMessages(prev => [...prev, { role: 'ai', text: data.reply }]);
        } catch (err) {
            setMessages(prev => [...prev, { role: 'ai', text: 'Sorry, I encountered an error. Please try again.' }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            position: 'fixed',
            bottom: '24px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 50,
            width: expanded ? '500px' : 'auto',
            maxWidth: '90vw'
        }}>
            {/* Chat Window */}
            {expanded && (
                <div style={{
                    background: 'rgba(255, 255, 255, 0.95)',
                    backdropFilter: 'blur(12px)',
                    borderRadius: '20px',
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                    marginBottom: '16px',
                    height: '500px',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden'
                }}>
                    {/* Header */}
                    <div style={{ padding: '16px', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ width: '8px', height: '8px', background: '#22c55e', borderRadius: '50%' }}></div>
                            <span style={{ fontWeight: '600', color: '#374151' }}>Gemini Assistant</span>
                        </div>
                        <button onClick={() => setExpanded(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af' }}>
                            <i className="fa-solid fa-minus"></i>
                        </button>
                    </div>

                    {/* Messages */}
                    <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {messages.length === 0 && (
                            <div style={{ textAlign: 'center', color: '#6b7280', marginTop: '40px' }}>
                                <i className="fa-solid fa-wand-magic-sparkles" style={{ fontSize: '24px', marginBottom: '12px', color: '#d1d5db' }}></i>
                                <p>Ask me anything about your channel growth!</p>
                            </div>
                        )}
                        {messages.map((msg, idx) => (
                            <div key={idx} style={{
                                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                                maxWidth: '85%',
                                background: msg.role === 'user' ? '#2563eb' : '#f3f4f6',
                                color: msg.role === 'user' ? 'white' : '#1f2937',
                                padding: '12px 16px',
                                borderRadius: '16px',
                                borderBottomRightRadius: msg.role === 'user' ? '4px' : '16px',
                                borderBottomLeftRadius: msg.role === 'ai' ? '4px' : '16px',
                                lineHeight: '1.5',
                                fontSize: '14px'
                            }}>
                                {msg.text}
                            </div>
                        ))}
                        {loading && (
                            <div style={{ alignSelf: 'flex-start', padding: '12px 16px', background: '#f3f4f6', borderRadius: '16px', color: '#6b7280', fontSize: '13px' }}>
                                <i className="fa-solid fa-circle-notch fa-spin"></i> Thinking...
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                </div>
            )}

            {/* Input Bar */}
            <form onSubmit={handleSubmit} style={{
                background: '#1f2937', // Dark bar like reference
                borderRadius: '99px',
                padding: '8px 8px 8px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                transition: 'width 0.3s'
            }}>
                <i className="fa-solid fa-sparkles" style={{ color: '#fbbf24' }}></i>
                <input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="How can I help you grow today?"
                    style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'white',
                        fontSize: '14px',
                        width: expanded ? '100%' : '250px',
                        outline: 'none'
                    }}
                />
                <button type="submit" style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    background: '#374151',
                    border: 'none',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'background 0.2s'
                }}>
                    <i className="fa-solid fa-arrow-up"></i>
                </button>
            </form>
        </div>
    );
}
