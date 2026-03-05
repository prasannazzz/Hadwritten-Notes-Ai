'use client';

import { useState } from 'react';
import { FileDown, Loader2, CheckCircle } from 'lucide-react';

interface Props { docId: string; filename: string; }

export default function ReportButton({ docId, filename }: Props) {
    const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
    const [error, setError] = useState('');

    async function download() {
        setState('loading'); setError('');
        try {
            const resp = await fetch('/api/report', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ doc_id: docId, filename }),
            });
            if (!resp.ok) {
                const j = await resp.json().catch(() => ({}));
                throw new Error(j.error ?? 'Report generation failed');
            }
            // Trigger browser download
            const blob = await resp.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${filename.replace(/\.pdf$/i, '')}_report.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            setState('done');
            setTimeout(() => setState('idle'), 3000);
        } catch (e: any) {
            setError(e.message);
            setState('error');
        }
    }

    return (
        <div className="flex flex-col items-center justify-center h-full gap-6 p-8" style={{ background: 'var(--bg)' }}>
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
                style={{ background: 'rgba(92,124,250,0.12)' }}>
                <FileDown size={28} style={{ color: 'var(--brand)' }} />
            </div>

            <div className="text-center">
                <h2 className="text-lg font-bold">PDF Study Report</h2>
                <p className="text-sm mt-1 max-w-xs" style={{ color: 'var(--text-muted)' }}>
                    Download a beautifully formatted report with an AI summary, key points, and quiz questions.
                </p>
            </div>

            <div className="card w-full max-w-xs">
                <ul className="text-sm space-y-2" style={{ color: 'var(--text-muted)' }}>
                    {[
                        'Cover page with document info',
                        'AI-generated overview summary',
                        'Key topics & per-page highlights',
                        '5 practice MCQ questions',
                        'Confidence-scored sources',
                    ].map((item) => (
                        <li key={item} className="flex items-center gap-2">
                            <CheckCircle size={13} style={{ color: 'var(--brand)', flexShrink: 0 }} />
                            {item}
                        </li>
                    ))}
                </ul>
            </div>

            <button
                onClick={download}
                disabled={state === 'loading'}
                className="btn-primary flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed px-8"
            >
                {state === 'loading' && <Loader2 size={16} className="animate-spin" />}
                {state === 'done' && <CheckCircle size={16} />}
                {state === 'loading' ? 'Generating report…' : state === 'done' ? 'Downloaded!' : 'Download PDF Report'}
            </button>

            {state === 'error' && (
                <p className="text-red-400 text-sm text-center">{error}</p>
            )}

            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                This may take ~30 seconds — the AI reads all your notes.
            </p>
        </div>
    );
}
