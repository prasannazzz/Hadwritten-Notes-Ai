'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, BookOpen, Sparkles } from 'lucide-react';
import SourceCard from './SourceCard';

interface Source { page: number; text: string; score: number; doc_id: string; }
interface Message {
    role: 'user' | 'assistant';
    content: string;
    sources?: Source[];
    confidence?: number;
    loading?: boolean;
}

interface Props {
    docId: string;
    onSourcePageClick: (page: number) => void;
}

export default function ChatWindow({ docId, onSourcePageClick }: Props) {
    const [messages, setMessages] = useState<Message[]>([
        {
            role: 'assistant',
            content: "Hello! I've loaded your notes and I'm ready to help. Ask me anything about the content.",
        },
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    // Auto-scroll on new messages
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    async function sendMessage() {
        const q = input.trim();
        if (!q || loading) return;
        setInput('');

        // Add user message
        const history = messages
            .filter((m) => !m.loading)
            .map((m) => ({ role: m.role, content: m.content }));

        setMessages((prev) => [
            ...prev,
            { role: 'user', content: q },
            { role: 'assistant', content: '', loading: true },
        ]);
        setLoading(true);

        try {
            // Use SSE streaming endpoint
            const res = await fetch('/api/chat/stream', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question: q, doc_id: docId, history }),
            });

            if (!res.body) throw new Error('No response body');

            const reader = res.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            let fullText = '';
            let sources: Source[] = [];
            let confidence = 0;

            const updateLast = (patch: Partial<Message>) =>
                setMessages((prev) => {
                    const copy = [...prev];
                    copy[copy.length - 1] = { ...copy[copy.length - 1], ...patch };
                    return copy;
                });

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() ?? '';

                for (const line of lines) {
                    if (!line.startsWith('data: ')) continue;
                    try {
                        const json = JSON.parse(line.slice(6));
                        if (json.type === 'meta') {
                            sources = json.sources;
                            confidence = json.confidence;
                        } else if (json.type === 'token') {
                            fullText += json.token;
                            updateLast({ content: fullText, loading: true, sources, confidence });
                        } else if (json.type === 'done') {
                            updateLast({ content: fullText, loading: false, sources, confidence });
                        } else if (json.type === 'error') {
                            updateLast({ content: `Error: ${json.message}`, loading: false });
                        }
                    } catch (_) { }
                }
            }

            updateLast({ loading: false });
        } catch (err: any) {
            setMessages((prev) => {
                const copy = [...prev];
                copy[copy.length - 1] = {
                    role: 'assistant',
                    content: `Sorry, I encountered an error: ${err.message}`,
                    loading: false,
                };
                return copy;
            });
        } finally {
            setLoading(false);
        }
    }

    function handleKey(e: React.KeyboardEvent) {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
    }

    return (
        <div className="flex flex-col h-full" style={{ background: 'var(--bg)' }}>
            {/* ── Header ─────────────────────────────────────────── */}
            <div className="px-5 py-4 border-b flex items-center gap-3" style={{ borderColor: 'var(--border)' }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{ background: 'rgba(92,124,250,0.12)' }}>
                    <Sparkles size={15} style={{ color: 'var(--brand)' }} />
                </div>
                <div>
                    <p className="text-sm font-semibold">NotesMind AI</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>gemma3:4b · local</p>
                </div>
            </div>

            {/* ── Messages ───────────────────────────────────────── */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
                {messages.map((msg, i) => (
                    <div key={i} className={`flex gap-3 message-bubble ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                        {/* Avatar */}
                        <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center"
                            style={{
                                background: msg.role === 'user' ? 'rgba(92,124,250,0.15)' : 'rgba(45,212,191,0.12)',
                            }}>
                            {msg.role === 'user'
                                ? <User size={16} style={{ color: 'var(--brand)' }} />
                                : <Bot size={16} style={{ color: 'var(--success)' }} />
                            }
                        </div>

                        {/* Bubble */}
                        <div className={`max-w-[80%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                            <div
                                className="px-4 py-3 rounded-2xl text-sm leading-relaxed"
                                style={{
                                    background: msg.role === 'user' ? 'linear-gradient(135deg,#5c7cfa,#748ffc)' : 'var(--surface)',
                                    color: msg.role === 'user' ? '#fff' : 'var(--text)',
                                    borderBottomRightRadius: msg.role === 'user' ? '4px' : '16px',
                                    borderBottomLeftRadius: msg.role === 'user' ? '16px' : '4px',
                                    border: msg.role === 'assistant' ? '1px solid var(--border)' : 'none',
                                }}
                            >
                                {msg.loading && !msg.content
                                    ? <span className="flex items-center gap-2"><Loader2 size={14} className="animate-spin" style={{ color: 'var(--brand)' }} /> Thinking…</span>
                                    : <span className={msg.loading ? 'typing-cursor' : ''} style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</span>
                                }
                            </div>

                            {/* Confidence badge */}
                            {msg.confidence != null && msg.confidence > 0 && !msg.loading && (
                                <div className="mt-1.5 flex items-center gap-1 text-xs px-2 py-1 rounded-lg"
                                    style={{ background: 'rgba(45,212,191,0.1)', color: 'var(--success)' }}>
                                    <BookOpen size={10} />
                                    {Math.round(msg.confidence * 100)}% confidence
                                </div>
                            )}

                            {/* Sources */}
                            {msg.role === 'assistant' && msg.sources?.length && !msg.loading && (
                                <SourceCard sources={msg.sources} onPageClick={onSourcePageClick} />
                            )}
                        </div>
                    </div>
                ))}
                <div ref={bottomRef} />
            </div>

            {/* ── Input ──────────────────────────────────────────── */}
            <div className="px-5 py-4 border-t" style={{ borderColor: 'var(--border)' }}>
                <div className="flex gap-3 items-end">
                    <textarea
                        ref={inputRef}
                        className="input-field flex-1 resize-none"
                        rows={1}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKey}
                        placeholder="Ask about your notes… (Enter to send)"
                        style={{ maxHeight: '120px', overflowY: 'auto' }}
                        disabled={loading}
                    />
                    <button
                        onClick={sendMessage}
                        disabled={loading || !input.trim()}
                        className="btn-primary w-11 h-11 flex items-center justify-center rounded-xl flex-shrink-0 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        {loading
                            ? <Loader2 size={16} className="animate-spin" />
                            : <Send size={16} />
                        }
                    </button>
                </div>
                <p className="text-xs mt-2 text-center" style={{ color: 'var(--text-muted)' }}>
                    Answers are based only on uploaded notes · powered by Ollama
                </p>
            </div>
        </div>
    );
}
