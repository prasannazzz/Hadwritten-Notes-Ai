'use client';

import { useState } from 'react';
import axios from 'axios';
import {
    BookOpen, Tag, Lightbulb, Loader2,
    ChevronDown, ChevronUp, Copy, Check
} from 'lucide-react';

interface KeyPoint { page: number; point: string; }
interface SummaryData {
    summary: string;
    topics: string[];
    keyPoints: KeyPoint[];
    pageCount: number;
    chunkCount: number;
}

interface Props { docId: string; filename: string; }

export default function SummaryPanel({ docId, filename }: Props) {
    const [data, setData] = useState<SummaryData | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);
    const [expanded, setExpanded] = useState(true);

    async function fetchSummary() {
        setLoading(true); setError('');
        try {
            const resp = await axios.post('/api/summary', { doc_id: docId });
            setData(resp.data);
        } catch (e: any) {
            setError(e?.response?.data?.error ?? e.message ?? 'Failed to generate summary');
        } finally { setLoading(false); }
    }

    function copyText() {
        if (!data) return;
        const text = [
            `Summary: ${data.summary}`,
            `Topics: ${data.topics.join(', ')}`,
            data.keyPoints.map((k) => `Page ${k.page}: ${k.point}`).join('\n'),
        ].join('\n\n');
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    return (
        <div className="flex flex-col h-full overflow-y-auto p-4 md:p-6 gap-6 relative bg-transparent scroll-smooth">
            {/* ── Background decoration ──────────────────────────── */}
            <div className="absolute top-20 left-10 w-72 h-72 bg-indigo-500/5 rounded-full blur-[80px] pointer-events-none z-0" />

            {/* ── Header ───────────────────────────────────── */}
            <div className="flex items-center justify-between relative z-10">
                <div>
                    <h2 className="text-lg font-bold text-slate-800 tracking-wide flex items-center gap-2">
                        <BookOpen size={18} className="text-indigo-600" />
                        AI Summary
                    </h2>
                    <p className="text-[13px] font-medium text-slate-500 mt-1 truncate max-w-sm">
                        {filename}
                    </p>
                </div>
                {data && (
                    <button onClick={copyText}
                        className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-300 bg-white/80 hover:bg-indigo-50/80 border border-slate-200/60 text-slate-600 hover:text-indigo-600 shadow-sm">
                        {copied ? <><Check size={14} className="text-emerald-500" /> Copied</> : <><Copy size={14} /> Copy</>}
                    </button>
                )}
            </div>

            {/* ── Generate button ───────────────────────── */}
            {!data && !loading && (
                <div className="flex flex-col items-center justify-center gap-5 py-24 relative z-10 m-auto">
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-sm relative group"
                        style={{ background: 'linear-gradient(135deg, rgba(79,70,229,0.15), rgba(6,182,212,0.1))' }}>
                        <div className="absolute inset-0 bg-indigo-500/10 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        <BookOpen size={28} className="text-indigo-600 relative z-10 drop-shadow-sm" />
                    </div>
                    <div className="text-center max-w-xs">
                        <p className="font-bold text-slate-900 text-lg">Generate Intelligence</p>
                        <p className="text-sm mt-2 text-slate-500 leading-relaxed font-medium">
                            Let Gemma3 analyze your notes and build a comprehensive overview.
                        </p>
                    </div>
                    <button onClick={fetchSummary} className="btn-primary mt-2">
                        Start Analysis
                    </button>
                </div>
            )}

            {/* ── Loading ───────────────────────────────── */}
            {loading && (
                <div className="flex flex-col items-center justify-center gap-4 py-24 relative z-10 m-auto">
                    <div className="relative">
                        <div className="absolute inset-0 bg-indigo-500/10 rounded-full blur-md animate-pulse" />
                        <Loader2 size={32} className="animate-spin text-indigo-500 relative z-10" />
                    </div>
                    <p className="text-[15px] font-medium text-indigo-500 animate-pulse tracking-wide">
                        Synthesizing document context…
                    </p>
                </div>
            )}

            {/* ── Error ────────────────────────────────── */}
            {error && (
                <div className="glass border border-red-200 bg-red-50/50 text-red-600 text-sm p-4 rounded-2xl relative z-10 flex items-center gap-3 shadow-sm">
                    <div className="w-1.5 h-full absolute left-0 top-0 bottom-0 bg-red-500 rounded-l-2xl opacity-50" />
                    <p className="font-medium ml-2">{error}</p>
                </div>
            )}

            {/* ── Results ──────────────────────────────── */}
            {data && (
                <div className="flex flex-col gap-6 animate-fade-in relative z-10 pb-8">
                    {/* Stats bar */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[
                            { label: 'Pages Processed', value: data.pageCount },
                            { label: 'Knowledge Chunks', value: data.chunkCount },
                            { label: 'Topics Identified', value: data.topics.length },
                            { label: 'Key Points', value: data.keyPoints.length },
                        ].map(({ label, value }) => (
                            <div key={label} className="glass flex flex-col items-center justify-center py-4 rounded-2xl border border-slate-200/50 bg-white/60 shadow-sm hover:bg-white/90 transition-colors relative overflow-hidden group">
                                <div className="absolute -inset-2 bg-gradient-to-br from-indigo-500/0 to-cyan-500/0 group-hover:from-indigo-500/5 group-hover:to-cyan-500/5 transition-colors duration-500" />
                                <p className="text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-cyan-500 drop-shadow-sm">{value}</p>
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">{label}</p>
                            </div>
                        ))}
                    </div>

                    {/* Overview */}
                    <div className="glass p-5 rounded-2xl border border-slate-200/50 bg-white/60 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-indigo-500 to-cyan-400 opacity-80" />
                        <h3 className="text-xs font-bold mb-3 flex items-center gap-2 text-indigo-600 uppercase tracking-widest ml-2">
                            <BookOpen size={14} /> Executive Summary
                        </h3>
                        <p className="text-[15px] leading-relaxed text-slate-700 ml-2 font-medium">{data.summary}</p>
                    </div>

                    {/* Topics */}
                    {data.topics.length > 0 && (
                        <div className="glass p-5 rounded-2xl border border-slate-200/50 bg-white/60 shadow-sm">
                            <h3 className="text-xs font-bold mb-4 flex items-center gap-2 text-cyan-600 uppercase tracking-widest">
                                <Tag size={14} /> Core Concepts
                            </h3>
                            <div className="flex flex-wrap gap-2.5">
                                {data.topics.map((t) => (
                                    <span key={t} className="px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-colors duration-300 shadow-sm hover:shadow-[0_0_15px_rgba(6,182,212,0.15)] bg-cyan-50/50"
                                        style={{ color: '#0891b2', border: '1px solid rgba(6,182,212,0.2)' }}>
                                        {t}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Key Points */}
                    {data.keyPoints.length > 0 && (
                        <div className="glass p-5 rounded-2xl border border-slate-200/50 bg-white/60 shadow-sm">
                            <button
                                onClick={() => setExpanded((v) => !v)}
                                className="w-full flex items-center justify-between text-xs font-bold text-amber-600 uppercase tracking-widest hover:text-amber-500 transition-colors">
                                <span className="flex items-center gap-2"><Lightbulb size={14} /> Critical Insights ({data.keyPoints.length})</span>
                                <div className="p-1 rounded-md bg-amber-500/10 text-amber-600">
                                    {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                </div>
                            </button>
                            {expanded && (
                                <div className="mt-5 flex flex-col gap-3">
                                    {data.keyPoints.map((kp, i) => (
                                        <div key={i} className="flex gap-4 items-start p-3 rounded-xl bg-white/40 hover:bg-white/80 transition-colors border border-transparent hover:border-slate-200/60 shadow-sm">
                                            <span className="flex-shrink-0 px-2.5 py-1 rounded-md text-[11px] font-bold tabular-nums bg-amber-50"
                                                style={{ color: '#d97706', border: '1px solid rgba(251,191,36,0.3)' }}>
                                                Pg. {kp.page}
                                            </span>
                                            <span className="text-[14px] leading-relaxed text-slate-700 font-medium pt-0.5">{kp.point}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Regenerate button */}
                    <button onClick={fetchSummary} disabled={loading}
                        className="text-[13px] font-bold self-center text-slate-400 hover:text-indigo-600 transition-colors uppercase tracking-widest mt-2">
                        Regenerate Report
                    </button>
                </div>
            )}
        </div>
    );
}
