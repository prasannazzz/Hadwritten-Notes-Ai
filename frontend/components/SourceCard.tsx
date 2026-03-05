'use client';

import { BookOpen, ExternalLink } from 'lucide-react';

interface Source {
    page: number;
    text: string;
    score: number;
    doc_id: string;
}

interface Props {
    sources: Source[];
    onPageClick: (page: number) => void;
}

export default function SourceCard({ sources, onPageClick }: Props) {
    if (!sources.length) return null;

    return (
        <div className="mt-3 animate-fade-in">
            <p className="text-xs font-bold mb-2 text-slate-400 tracking-widest uppercase">
                📚 Sources
            </p>
            <div className="flex flex-wrap gap-2">
                {sources.map((src, i) => (
                    <button
                        key={i}
                        onClick={() => onPageClick(src.page)}
                        title={src.text}
                        className="group flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 shadow-sm"
                        style={{
                            background: 'linear-gradient(135deg, rgba(6,182,212,0.1), rgba(99,102,241,0.05))',
                            border: '1px solid rgba(6,182,212,0.2)',
                            color: '#0891b2',
                        }}
                    >
                        <BookOpen size={12} className="text-cyan-600" />
                        Page {src.page}
                        <span className="ml-1 px-1.5 py-0.5 rounded-md bg-white/50 text-indigo-600 border border-indigo-100/50 shadow-sm opacity-80 group-hover:opacity-100 transition-opacity">
                            {Math.round(src.score * 100)}%
                        </span>
                        <ExternalLink size={12} className="opacity-0 group-hover:opacity-80 transition-opacity text-cyan-700" />
                    </button>
                ))}
            </div>

            {/* First source preview */}
            {sources[0] && (
                <div className="mt-3 p-3.5 rounded-xl text-[13px] leading-relaxed relative overflow-hidden border border-slate-200/60 bg-slate-50 shadow-sm"
                >
                    <div className="absolute top-0 left-0 w-1 h-full bg-cyan-400 opacity-60" />
                    <span className="font-bold text-slate-800 mr-2">
                        Page {sources[0].page}:
                    </span>{' '}
                    <span className="font-medium text-slate-600">{sources[0].text}</span>
                </div>
            )}
        </div>
    );
}
