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
        <div className="flex flex-col h-full bg-transparent relative">
            {/* ── Background decoration ──────────────────────────── */}
            <div className="absolute inset-0 bg-slate-50/40 pointer-events-none z-0" />
            <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none z-0" />

            {/* ── Header ─────────────────────────────────────────── */}
            <div className="px-5 py-4 border-b border-black/5 bg-white/70 backdrop-blur-xl relative z-10 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shadow-inner"
                    style={{ background: 'linear-gradient(135deg, rgba(79,70,229,0.15), rgba(6,182,212,0.1))' }}>
                    <Sparkles size={16} className="text-cyan-600" />
                </div>
                <div>
                    <h2 className="text-sm font-bold text-slate-800 tracking-wide">NotesMind Assistant</h2>
                    <p className="text-xs font-semibold text-indigo-500 mt-0.5">Gemma3 Local · Offline Intel</p>
                </div>
            </div>

            {/* ── Messages ───────────────────────────────────────── */}
            <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6 space-y-8 relative z-10 scroll-smooth">
                {messages.map((msg, i) => (
                    <div key={i} className={`flex gap-4 message-bubble ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                        {/* Avatar */}
                        <div className="flex-shrink-0 w-9 h-9 rounded-xl flex items-center justify-center shadow-sm"
                            style={{
                                background: msg.role === 'user'
                                    ? 'linear-gradient(135deg, rgba(79,70,229,0.15), rgba(79,70,229,0.05))'
                                    : 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(6,182,212,0.1))',
                                border: `1px solid ${msg.role === 'user' ? 'rgba(79,70,229,0.2)' : 'rgba(16,185,129,0.2)'}`
                            }}>
                            {msg.role === 'user'
                                ? <User size={18} className="text-indigo-600" />
                                : <Bot size={18} className="text-emerald-600" />
                            }
                        </div>

                        {/* Bubble */}
                        <div className={`max-w-[85%] sm:max-w-[75%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col`}>
                            <div
                                className="px-5 py-3.5 text-[15px] leading-relaxed shadow-sm relative group"
                                style={{
                                    background: msg.role === 'user'
                                        ? 'linear-gradient(135deg, #4f46e5, #0ea5e9)'
                                        : 'rgba(255, 255, 255, 0.95)',
                                    backdropFilter: msg.role === 'assistant' ? 'blur(12px)' : 'none',
                                    color: msg.role === 'user' ? '#fff' : '#1e293b',
                                    borderBottomRightRadius: msg.role === 'user' ? '6px' : '20px',
                                    borderBottomLeftRadius: msg.role === 'user' ? '20px' : '6px',
                                    borderTopLeftRadius: '20px',
                                    borderTopRightRadius: '20px',
                                    border: msg.role === 'assistant' ? '1px solid rgba(0,0,0,0.06)' : '1px solid rgba(255,255,255,0.15)',
                                    boxShadow: msg.role === 'user' ? '0 4px 14px -4px rgba(79, 70, 229, 0.4)' : '0 4px 20px -2px rgba(0,0,0,0.06)'
                                }}
                            >
                                {msg.loading && !msg.content
                                    ? <span className="flex items-center gap-2 text-indigo-400 font-medium"><Loader2 size={16} className="animate-spin" /> Abstracting notes…</span>
                                    : <span className={msg.loading ? 'typing-cursor' : ''} style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</span>
                                }
                            </div>

                            {/* Confidence badge */}
                            {msg.confidence != null && msg.confidence > 0 && !msg.loading && (
                                <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md border border-emerald-500/20 shadow-sm"
                                    style={{ background: 'rgba(16,185,129,0.08)', color: '#059669' }}>
                                    <BookOpen size={11} />
                                    {Math.round(msg.confidence * 100)}% accuracy matched
                                </div>
                            )}

                            {/* Sources */}
                            {msg.role === 'assistant' && msg.sources?.length && !msg.loading && (
                                <div className="mt-3 w-full">
                                    <SourceCard sources={msg.sources} onPageClick={onSourcePageClick} />
                                </div>
                            )}
                        </div>
                    </div>
                ))}
                <div ref={bottomRef} className="h-4" />
            </div>

            {/* ── Input ──────────────────────────────────────────── */}
            <div className="px-4 py-4 border-t border-black/5 bg-white/70 backdrop-blur-xl relative z-10">
                <div className="flex gap-3 items-end max-w-4xl mx-auto relative group">
                    <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500/10 to-cyan-500/10 rounded-2xl blur opacity-0 group-focus-within:opacity-100 transition duration-500"></div>
                    <textarea
                        ref={inputRef}
                        className="input-field flex-1 resize-none relative z-10 !bg-white/90 !border-slate-200/60 focus:!border-indigo-400/50 shadow-sm"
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
                        className="btn-primary w-12 h-12 flex items-center justify-center rounded-xl flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed relative z-10 !p-0 shadow-md"
                    >
                        {loading
                            ? <Loader2 size={18} className="animate-spin" />
                            : <Send size={18} className="mr-0.5" />
                        }
                    </button>
                </div>
                <p className="text-[11px] font-semibold mt-3 text-center text-slate-400 tracking-wide">
                    Responses generated from uploaded notes only. Powered by Local Embeddings.
                </p>
            </div>
        </div>
    );
}
