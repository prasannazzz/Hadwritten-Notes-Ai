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
        <div className="flex flex-col h-full overflow-y-auto p-5 gap-5" style={{ background: 'var(--bg)' }}>

            {/* ── Header ───────────────────────────────────── */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-base font-semibold">AI Summary</h2>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {filename}
                    </p>
                </div>
                {data && (
                    <button onClick={copyText}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                        style={{ background: 'var(--surface-2)', color: 'var(--text-muted)' }}>
                        {copied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
                    </button>
                )}
            </div>

            {/* ── Generate button ───────────────────────── */}
            {!data && !loading && (
                <div className="flex flex-col items-center gap-4 py-14">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                        style={{ background: 'rgba(92,124,250,0.12)' }}>
                        <BookOpen size={24} style={{ color: 'var(--brand)' }} />
                    </div>
                    <div className="text-center">
                        <p className="font-semibold">Generate AI Summary</p>
                        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                            Extracts key topics and insights from all your notes
                        </p>
                    </div>
                    <button onClick={fetchSummary} className="btn-primary">
                        Generate Summary
                    </button>
                </div>
            )}

            {/* ── Loading ───────────────────────────────── */}
            {loading && (
                <div className="flex flex-col items-center gap-3 py-14">
                    <Loader2 size={28} className="animate-spin" style={{ color: 'var(--brand)' }} />
                    <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                        Reading all {'\u00A0'}pages and summarising…
                    </p>
                </div>
            )}

            {/* ── Error ────────────────────────────────── */}
            {error && (
                <div className="card border border-red-500/20 text-red-400 text-sm p-4">{error}</div>
            )}

            {/* ── Results ──────────────────────────────── */}
            {data && (
                <div className="flex flex-col gap-4 animate-fade-in">
                    {/* Stats bar */}
                    <div className="flex gap-3">
                        {[
                            { label: 'Pages', value: data.pageCount },
                            { label: 'Chunks', value: data.chunkCount },
                            { label: 'Topics', value: data.topics.length },
                            { label: 'Key Points', value: data.keyPoints.length },
                        ].map(({ label, value }) => (
                            <div key={label} className="card flex-1 text-center py-3">
                                <p className="text-lg font-bold" style={{ color: 'var(--brand)' }}>{value}</p>
                                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</p>
                            </div>
                        ))}
                    </div>

                    {/* Overview */}
                    <div className="card">
                        <p className="text-xs font-semibold mb-2 flex items-center gap-1.5"
                            style={{ color: 'var(--brand)' }}>
                            <BookOpen size={12} /> OVERVIEW
                        </p>
                        <p className="text-sm leading-relaxed">{data.summary}</p>
                    </div>

                    {/* Topics */}
                    {data.topics.length > 0 && (
                        <div className="card">
                            <p className="text-xs font-semibold mb-3 flex items-center gap-1.5"
                                style={{ color: 'var(--brand)' }}>
                                <Tag size={12} /> KEY TOPICS
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {data.topics.map((t) => (
                                    <span key={t} className="px-3 py-1 rounded-full text-xs font-medium"
                                        style={{ background: 'rgba(92,124,250,0.12)', color: 'var(--brand)', border: '1px solid rgba(92,124,250,0.25)' }}>
                                        {t}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Key Points */}
                    {data.keyPoints.length > 0 && (
                        <div className="card">
                            <button
                                onClick={() => setExpanded((v) => !v)}
                                className="w-full flex items-center justify-between text-xs font-semibold mb-1"
                                style={{ color: 'var(--brand)' }}>
                                <span className="flex items-center gap-1.5"><Lightbulb size={12} /> KEY POINTS ({data.keyPoints.length})</span>
                                {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </button>
                            {expanded && (
                                <div className="mt-3 flex flex-col gap-2">
                                    {data.keyPoints.map((kp, i) => (
                                        <div key={i} className="flex gap-3 text-sm">
                                            <span className="flex-shrink-0 px-2 py-0.5 rounded text-xs font-bold"
                                                style={{ background: 'rgba(92,124,250,0.12)', color: 'var(--brand)' }}>
                                                p.{kp.page}
                                            </span>
                                            <span style={{ color: 'var(--text)' }}>{kp.point}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Regenerate button */}
                    <button onClick={fetchSummary} disabled={loading}
                        className="text-xs font-medium self-center underline" style={{ color: 'var(--text-muted)' }}>
                        Regenerate
                    </button>
                </div>
            )}
        </div>
    );
}
