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
        <div className="flex flex-col items-center justify-center h-full gap-6 p-6 md:p-8 relative bg-transparent overflow-y-auto scroll-smooth">
            {/* ── Background decoration ──────────────────────────── */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none z-0" />

            <div className="w-20 h-20 rounded-3xl flex items-center justify-center shadow-sm relative group z-10"
                style={{ background: 'linear-gradient(135deg, rgba(79,70,229,0.1), rgba(6,182,212,0.1))' }}>
                <div className="absolute inset-0 bg-indigo-500/10 rounded-3xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <FileDown size={36} className="text-indigo-600 relative z-10 drop-shadow-sm" />
            </div>

            <div className="text-center z-10 max-w-sm">
                <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-cyan-600">PDF Study Report</h2>
                <p className="text-[15px] mt-3 leading-relaxed text-slate-500 font-medium">
                    Export a beautifully formatted, AI-generated summary and quiz directly to PDF.
                </p>
            </div>

            <div className="glass w-full max-w-xs p-5 rounded-3xl border border-slate-200/50 bg-white/60 shadow-lg relative z-10">
                <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-indigo-500 to-cyan-400 opacity-80" />
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-4 ml-2">Included in export</p>
                <ul className="text-[14px] space-y-3 font-medium text-slate-700 ml-2">
                    {[
                        'Cover page with document info',
                        'AI-generated executive summary',
                        'Key topics & critical insights',
                        '5 adaptive MCQ questions',
                        'Source attribution & confidence',
                    ].map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                            <CheckCircle size={16} className="text-cyan-600 mt-0.5 drop-shadow-sm flex-shrink-0" />
                            <span className="leading-snug">{item}</span>
                        </li>
                    ))}
                </ul>
            </div>

            <button
                onClick={download}
                disabled={state === 'loading'}
                className="btn-primary flex items-center gap-2.5 disabled:opacity-50 disabled:scale-100 px-8 py-3.5 mt-2 z-10 shadow-lg shadow-indigo-500/10 active:scale-[0.98] transition-all"
            >
                {state === 'loading' && <Loader2 size={18} className="animate-spin" />}
                {state === 'done' && <CheckCircle size={18} />}
                {state === 'loading' ? 'Synthesizing PDF…' : state === 'done' ? 'Successfully Downloaded!' : 'Download Complete Report'}
            </button>

            {state === 'error' && (
                <div className="glass border border-red-200 bg-red-50/50 text-red-600 shadow-sm text-sm p-4 rounded-2xl relative z-10 flex items-center gap-3">
                    <p className="font-medium">{error}</p>
                </div>
            )}

            <p className="text-[12px] font-medium text-slate-400 z-10 tracking-wide mt-2">
                This process takes ~30 seconds. Gemma3 is reading all pages.
            </p>
        </div>
    );
}
