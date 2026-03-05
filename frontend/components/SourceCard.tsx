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
            <p className="text-xs font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>
                📚 SOURCES
            </p>
            <div className="flex flex-wrap gap-2">
                {sources.map((src, i) => (
                    <button
                        key={i}
                        onClick={() => onPageClick(src.page)}
                        title={src.text}
                        className="group flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 hover:-translate-y-0.5"
                        style={{
                            background: 'rgba(92,124,250,0.1)',
                            border: '1px solid rgba(92,124,250,0.25)',
                            color: 'var(--brand)',
                        }}
                    >
                        <BookOpen size={11} />
                        Page {src.page}
                        <span className="ml-1 opacity-60 group-hover:opacity-100 transition-opacity">
                            {Math.round(src.score * 100)}%
                        </span>
                        <ExternalLink size={10} className="opacity-0 group-hover:opacity-60 transition-opacity" />
                    </button>
                ))}
            </div>

            {/* First source preview */}
            {sources[0] && (
                <div className="mt-2 p-3 rounded-xl text-xs leading-relaxed"
                    style={{ background: 'rgba(92,124,250,0.05)', border: '1px solid rgba(92,124,250,0.12)', color: 'var(--text-muted)' }}>
                    <span className="font-semibold" style={{ color: 'var(--brand)' }}>
                        Page {sources[0].page}:
                    </span>{' '}
                    {sources[0].text}
                </div>
            )}
        </div>
    );
}
