'use client';

import { useState, useCallback } from 'react';
import axios from 'axios';
import { Upload, File, CheckCircle, AlertCircle, X } from 'lucide-react';

interface UploadedDoc {
    doc_id: string;
    filename: string;
    pdf_url: string;
    pages: number;
    chunks: number;
}

interface Props {
    onSuccess: (doc: UploadedDoc) => void;
}

type Stage = 'idle' | 'uploading' | 'processing' | 'done' | 'error';

export default function UploadButton({ onSuccess }: Props) {
    const [stage, setStage] = useState<Stage>('idle');
    const [progress, setProgress] = useState(0);
    const [statusText, setStatusText] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [dragOver, setDragOver] = useState(false);

    const processFile = useCallback(async (file: File) => {
        if (!file || file.type !== 'application/pdf') {
            setErrorMsg('Please select a PDF file.');
            setStage('error');
            return;
        }

        setStage('uploading');
        setProgress(0);
        setErrorMsg('');
        setStatusText('Uploading PDF…');

        const formData = new FormData();
        formData.append('pdf', file);

        try {
            const { data } = await axios.post<UploadedDoc>('/api/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                onUploadProgress: (e) => {
                    if (e.total) {
                        const pct = Math.round((e.loaded / e.total) * 30); // upload = 0-30%
                        setProgress(pct);
                    }
                },
            });

            // Simulate progress for the OCR + embedding phase (backend is working)
            setStage('processing');
            let fake = 30;
            const ticker = setInterval(() => {
                fake = Math.min(fake + Math.random() * 4, 92);
                setProgress(Math.round(fake));
                if (fake < 50) setStatusText('Converting pages to images…');
                else if (fake < 70) setStatusText('Running OCR on handwriting…');
                else setStatusText('Generating embeddings…');
            }, 600);

            // The axios call already waited for everything — stop ticker
            clearInterval(ticker);
            setProgress(100);
            setStatusText(`Done! ${data.pages} pages · ${data.chunks} chunks`);
            setStage('done');
            onSuccess(data);
        } catch (err: any) {
            setErrorMsg(err?.response?.data?.error ?? err.message ?? 'Upload failed');
            setStage('error');
        }
    }, [onSuccess]);

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files[0];
        if (file) processFile(file);
    };

    const reset = () => { setStage('idle'); setProgress(0); setErrorMsg(''); setStatusText(''); };

    return (
        <div
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            className={`relative rounded-3xl border-2 transition-all duration-500 p-12 text-center cursor-pointer overflow-hidden ${dragOver
                ? 'border-indigo-400 bg-indigo-500/10 shadow-[0_0_50px_-12px_rgba(99,102,241,0.5)]'
                : 'border-indigo-500/20 border-dashed hover:border-indigo-500/40 hover:bg-indigo-500/5 bg-transparent'
                }`}
            onClick={() => stage === 'idle' && document.getElementById('pdf-input')?.click()}
        >
            {/* Ambient inner glow when dragging */}
            <div className={`absolute inset-0 bg-gradient-to-b from-indigo-500/10 to-transparent transition-opacity duration-500 pointer-events-none ${dragOver ? 'opacity-100' : 'opacity-0'}`} />

            <input
                id="pdf-input"
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) processFile(f); }}
            />

            {stage === 'idle' && (
                <div className="flex flex-col items-center gap-4 animate-fade-in relative z-10">
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-inner transition-transform group-hover:scale-105 duration-300"
                        style={{ background: 'linear-gradient(135deg, rgba(79,70,229,0.15), rgba(6,182,212,0.1))' }}>
                        <Upload size={28} className="text-indigo-600" />
                    </div>
                    <div>
                        <p className="font-semibold text-lg text-slate-800 tracking-tight">Select or drag PDF to analyze</p>
                        <p className="text-sm mt-1.5 font-medium text-slate-500">
                            Up to 50 MB · Unlimited extraction
                        </p>
                    </div>
                </div>
            )}

            {(stage === 'uploading' || stage === 'processing') && (
                <div className="flex flex-col items-center gap-5 animate-fade-in relative z-10">
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-inner animate-pulse-slow relative"
                        style={{ background: 'linear-gradient(135deg, rgba(79,70,229,0.15), rgba(6,182,212,0.1))' }}>
                        <div className="absolute inset-0 rounded-2xl border border-indigo-500/30 animate-ping opacity-20" />
                        <File size={28} className="text-cyan-500 drop-shadow-[0_0_8px_rgba(6,182,212,0.2)]" />
                    </div>
                    <p className="text-sm font-semibold text-indigo-600 tracking-wide">{statusText}</p>
                    <div className="w-full max-w-sm">
                        <div className="flex justify-between text-xs font-medium mb-2 text-slate-500 uppercase tracking-wider">
                            <span>Indexing</span><span className="text-indigo-600">{progress}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full overflow-hidden bg-slate-200 shadow-inner">
                            <div className="h-full rounded-full transition-all duration-500 ease-out"
                                style={{
                                    width: `${progress}%`,
                                    background: 'linear-gradient(90deg, #4f46e5, #0ea5e9, #4f46e5)',
                                    backgroundSize: '200% 100%',
                                    animation: 'shimmer 2s linear infinite'
                                }} />
                        </div>
                    </div>
                </div>
            )}

            {stage === 'done' && (
                <div className="flex flex-col items-center gap-4 animate-fade-in relative z-10">
                    <div className="relative">
                        <div className="absolute inset-0 bg-emerald-500/20 rounded-full blur-md" />
                        <CheckCircle size={48} className="text-emerald-500 drop-shadow-sm relative z-10" />
                    </div>
                    <p className="font-semibold text-base text-emerald-600">{statusText}</p>
                    <button onClick={(e) => { e.stopPropagation(); reset(); }}
                        className="text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors underline decoration-slate-300 hover:decoration-indigo-400 underline-offset-4 mt-2">
                        Upload another document
                    </button>
                </div>
            )}

            {stage === 'error' && (
                <div className="flex flex-col items-center gap-4 animate-fade-in relative z-10">
                    <div className="relative">
                        <div className="absolute inset-0 bg-red-500/20 rounded-full blur-md" />
                        <AlertCircle size={48} className="text-red-500 drop-shadow-sm relative z-10" />
                    </div>
                    <p className="text-sm font-medium text-red-600 max-w-xs">{errorMsg}</p>
                    <button onClick={(e) => { e.stopPropagation(); reset(); }}
                        className="btn-primary mt-2">
                        Try again
                    </button>
                </div>
            )}
        </div>
    );
}
