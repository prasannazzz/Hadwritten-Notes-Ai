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
            className="relative rounded-2xl border-2 border-dashed transition-all duration-300 p-10 text-center cursor-pointer"
            style={{
                borderColor: dragOver ? 'var(--brand)' : 'rgba(255,255,255,0.1)',
                background: dragOver ? 'rgba(92,124,250,0.06)' : 'var(--surface)',
                boxShadow: dragOver ? '0 0 40px rgba(92,124,250,0.15)' : 'none',
            }}
            onClick={() => stage === 'idle' && document.getElementById('pdf-input')?.click()}
        >
            <input
                id="pdf-input"
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) processFile(f); }}
            />

            {stage === 'idle' && (
                <div className="flex flex-col items-center gap-3 animate-fade-in">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                        style={{ background: 'rgba(92,124,250,0.12)' }}>
                        <Upload size={24} style={{ color: 'var(--brand)' }} />
                    </div>
                    <div>
                        <p className="font-semibold text-base">Drop your handwritten PDF here</p>
                        <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                            or click to browse · PDF up to 50 MB
                        </p>
                    </div>
                </div>
            )}

            {(stage === 'uploading' || stage === 'processing') && (
                <div className="flex flex-col items-center gap-4 animate-fade-in">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                        style={{ background: 'rgba(92,124,250,0.12)' }}>
                        <File size={24} style={{ color: 'var(--brand)' }} />
                    </div>
                    <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>{statusText}</p>
                    <div className="w-full max-w-xs">
                        <div className="flex justify-between text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>
                            <span>Processing</span><span>{progress}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-2)' }}>
                            <div className="h-full rounded-full transition-all duration-500"
                                style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #5c7cfa, #91a7ff)' }} />
                        </div>
                    </div>
                </div>
            )}

            {stage === 'done' && (
                <div className="flex flex-col items-center gap-3 animate-fade-in">
                    <CheckCircle size={40} style={{ color: 'var(--success)' }} />
                    <p className="font-semibold text-sm" style={{ color: 'var(--success)' }}>{statusText}</p>
                    <button onClick={(e) => { e.stopPropagation(); reset(); }}
                        className="text-xs underline" style={{ color: 'var(--text-muted)' }}>
                        Upload another
                    </button>
                </div>
            )}

            {stage === 'error' && (
                <div className="flex flex-col items-center gap-3 animate-fade-in">
                    <AlertCircle size={40} style={{ color: '#f87171' }} />
                    <p className="text-sm font-medium text-red-400">{errorMsg}</p>
                    <button onClick={(e) => { e.stopPropagation(); reset(); }}
                        className="btn-primary text-xs">
                        Try again
                    </button>
                </div>
            )}
        </div>
    );
}
