'use client';

import { useState } from 'react';
import axios from 'axios';
import {
    Trophy, Brain, Loader2, ChevronRight,
    CheckCircle, XCircle, RefreshCw, TrendingUp
} from 'lucide-react';

interface Question {
    id: number;
    question: string;
    options: string[];
    answer: string;   // 'A' | 'B' | 'C' | 'D'
    explanation: string;
    difficulty: string;
    page: number;
}

interface Props { docId: string; }

type QuizState = 'idle' | 'loading' | 'active' | 'review' | 'error';

export default function QuizPanel({ docId }: Props) {
    const [state, setState] = useState<QuizState>('idle');
    const [questions, setQuestions] = useState<Question[]>([]);
    const [current, setCurrent] = useState(0);
    const [selected, setSelected] = useState<string | null>(null);
    const [answers, setAnswers] = useState<string[]>([]);   // user's answers per question
    const [difficulty, setDifficulty] = useState('easy');
    const [error, setError] = useState('');

    // Compute score ratio from answers so far
    const scoreRatio = answers.length
        ? answers.filter((a, i) => a === questions[i]?.answer).length / answers.length
        : 0;

    const correctCount = answers.filter((a, i) => a === questions[i]?.answer).length;

    async function startQuiz() {
        setState('loading'); setError('');
        try {
            const resp = await axios.post('/api/quiz', {
                doc_id: docId,
                count: 5,
                score_ratio: scoreRatio,
            });
            setQuestions(resp.data.questions ?? []);
            setDifficulty(resp.data.difficulty ?? 'easy');
            setCurrent(0);
            setSelected(null);
            setAnswers([]);
            setState('active');
        } catch (e: any) {
            setError(e?.response?.data?.error ?? e.message);
            setState('error');
        }
    }

    function submitAnswer() {
        if (!selected) return;
        const newAnswers = [...answers, selected];
        setAnswers(newAnswers);

        if (current + 1 >= questions.length) {
            setState('review');
        } else {
            setCurrent((c) => c + 1);
            setSelected(null);
        }
    }

    function restart() {
        setState('idle');
        setAnswers([]);
        setQuestions([]);
        setCurrent(0);
        setSelected(null);
    }

    const difficultyColor: Record<string, string> = {
        easy: '#2dd4bf', medium: '#f59e0b', hard: '#f87171',
    };

    // ── IDLE ─────────────────────────────────────────────────────────────────
    if (state === 'idle') return (
        <div className="flex flex-col items-center justify-center h-full gap-6 p-6 md:p-8 relative bg-transparent">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none z-0" />

            <div className="w-20 h-20 rounded-3xl flex items-center justify-center shadow-sm relative group z-10"
                style={{ background: 'linear-gradient(135deg, rgba(6,182,212,0.1), rgba(79,70,229,0.1))' }}>
                <div className="absolute inset-0 bg-cyan-500/10 rounded-3xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <Brain size={36} className="text-cyan-600 relative z-10 drop-shadow-sm" />
            </div>
            <div className="text-center z-10 max-w-sm">
                <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-600 to-indigo-600">Adaptive Quiz</h2>
                <p className="text-[15px] mt-3 leading-relaxed text-slate-500 font-medium">
                    Test your knowledge with AI-generated questions directly from your notes.
                </p>
            </div>
            <div className="flex gap-3 text-[11px] uppercase tracking-widest font-bold z-10 mt-2">
                {['easy', 'medium', 'hard'].map((d) => (
                    <span key={d} className="px-3.5 py-1.5 rounded-full"
                        style={{ background: `${difficultyColor[d]}15`, color: difficultyColor[d], border: `1px solid ${difficultyColor[d]}30` }}>
                        {d}
                    </span>
                ))}
            </div>
            <button onClick={startQuiz} className="btn-primary px-10 py-3.5 mt-4 z-10 text-[15px] tracking-wide">
                Start Challenge
            </button>
        </div>
    );

    // ── LOADING ───────────────────────────────────────────────────────────────
    if (state === 'loading') return (
        <div className="flex flex-col items-center justify-center h-full gap-4 relative bg-transparent">
            <div className="absolute inset-0 bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none z-0" />
            <div className="relative z-10">
                <div className="absolute inset-0 bg-cyan-500/10 rounded-full blur-lg animate-pulse" />
                <Loader2 size={36} className="animate-spin text-cyan-600 relative z-10" />
            </div>
            <p className="text-[15px] font-medium text-cyan-600 animate-pulse tracking-wide z-10">Formulating questions…</p>
        </div>
    );

    // ── ERROR ─────────────────────────────────────────────────────────────────
    if (state === 'error') return (
        <div className="flex flex-col items-center justify-center h-full gap-5 p-8 relative bg-transparent">
            <div className="glass border border-red-200 bg-red-50/50 text-red-600 p-5 rounded-2xl max-w-sm text-center shadow-sm relative z-10">
                <XCircle size={32} className="mx-auto mb-3 opacity-80" />
                <p className="text-[15px] font-medium leading-relaxed">{error}</p>
            </div>
            <button onClick={startQuiz} className="btn-primary z-10 px-8">Try Again</button>
        </div>
    );

    // ── REVIEW / RESULTS ──────────────────────────────────────────────────────
    if (state === 'review') {
        const pct = Math.round((correctCount / questions.length) * 100);
        return (
            <div className="flex flex-col p-4 md:p-6 gap-6 overflow-y-auto relative bg-transparent scroll-smooth">
                <div className="absolute top-0 right-0 w-72 h-72 bg-emerald-500/5 rounded-full blur-[80px] pointer-events-none z-0" />

                {/* Score card */}
                <div className="glass text-center py-8 rounded-3xl border border-slate-200/60 shadow-lg relative overflow-hidden z-10 bg-white/70">
                    <div className="absolute inset-0 bg-gradient-to-b from-white/40 to-transparent" />
                    <Trophy size={48} className="mx-auto mb-4 drop-shadow-[0_0_15px_rgba(45,212,191,0.2)]" style={{ color: pct >= 80 ? '#059669' : pct >= 50 ? '#d97706' : '#ef4444' }} />
                    <p className="text-5xl font-black tracking-tight" style={{ color: pct >= 80 ? '#059669' : pct >= 50 ? '#d97706' : '#ef4444' }}>{pct}%</p>
                    <p className="text-[15px] mt-3 font-medium text-slate-600">
                        {correctCount} out of {questions.length} correct
                    </p>
                    <div className="inline-flex items-center gap-2 justify-center mt-5 px-4 py-2 rounded-xl text-[13px] font-bold tracking-wide uppercase shadow-sm bg-white border border-slate-200"
                        style={{ color: 'var(--text-muted)' }}>
                        <TrendingUp size={14} className={pct >= 80 ? 'text-emerald-500' : 'text-slate-400'} />
                        {pct >= 80 ? 'Next: HARDER' : pct >= 50 ? 'Next: MEDIUM' : 'KEEP PRACTICING'}
                    </div>
                </div>

                {/* Per-question review */}
                <div className="flex flex-col gap-4 z-10">
                    {questions.map((q, i) => {
                        const correct = answers[i] === q.answer;
                        return (
                            <div key={q.id} className="glass flex flex-col gap-4 p-5 rounded-2xl border border-slate-200/60 bg-white/60 shadow-sm">
                                <div className="flex items-start gap-3">
                                    {correct
                                        ? <CheckCircle size={20} className="flex-shrink-0 mt-0.5 text-emerald-500 drop-shadow-sm" />
                                        : <XCircle size={20} className="flex-shrink-0 mt-0.5 text-red-500 drop-shadow-sm" />}
                                    <p className="text-[15px] font-semibold leading-relaxed text-slate-800">{q.question}</p>
                                </div>
                                <div className="pl-8 flex flex-col gap-2">
                                    {q.options.map((opt) => {
                                        const letter = opt[0];
                                        const isCorrect = letter === q.answer;
                                        const isYours = letter === answers[i];
                                        return (
                                            <div key={opt} className="flex items-center gap-2 text-[14px]"
                                                style={{
                                                    color: isCorrect ? '#059669' : isYours && !isCorrect ? '#ef4444' : '#64748b',
                                                    fontWeight: isCorrect || isYours ? '600' : '500',
                                                }}>
                                                <span className="w-5 text-center flex-shrink-0">{isCorrect ? '✓' : isYours ? '✗' : '·'}</span>
                                                <span>{opt}</span>
                                            </div>
                                        );
                                    })}
                                    <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200/50 shadow-sm">
                                        <p className="text-[13px] leading-relaxed text-slate-700 font-medium">
                                            <span className="text-slate-900 font-bold mr-1">Explanation:</span>
                                            {q.explanation}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="flex flex-col items-center gap-3 z-10 mt-4 mb-8">
                    <button onClick={startQuiz} className="btn-primary px-8 py-3.5 flex items-center gap-2 shadow-lg shadow-indigo-500/10">
                        <RefreshCw size={16} /> New Adaptive Quiz
                    </button>
                    <button onClick={restart} className="text-[13px] font-bold text-slate-400 hover:text-slate-700 uppercase tracking-widest transition-colors p-2">
                        Start Over
                    </button>
                </div>
            </div>
        );
    }

    // ── ACTIVE QUIZ ───────────────────────────────────────────────────────────
    const q = questions[current];
    const progress = ((current) / questions.length) * 100;

    return (
        <div className="flex flex-col h-full p-4 md:p-6 gap-6 relative bg-transparent">
            {/* ── Background decoration ──────────────────────────── */}
            <div className="absolute -top-20 -right-20 w-96 h-96 bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none z-0" />

            {/* Progress header */}
            <div className="flex flex-col gap-3 relative z-10">
                <div className="flex items-center justify-between text-[12px] font-bold uppercase tracking-widest text-slate-500">
                    <span>Q {current + 1} / {questions.length}</span>
                    <span className="px-3 py-1 rounded-md shadow-sm bg-white border border-slate-100"
                        style={{ color: difficultyColor[q.difficulty] ?? 'var(--brand)' }}>
                        {q.difficulty}
                    </span>
                    <span>Score: {correctCount}</span>
                </div>
                {/* Progress bar */}
                <div className="w-full h-1.5 rounded-full overflow-hidden bg-slate-200 shadow-inner">
                    <div className="h-full rounded-full transition-all duration-500 ease-out"
                        style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #0ea5e9, #4f46e5)' }} />
                </div>
            </div>

            {/* Question */}
            <div className="glass flex-1 flex flex-col p-6 rounded-3xl border border-slate-200/60 bg-white/70 shadow-xl relative z-10 overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-400 to-indigo-500 opacity-80" />

                <p className="font-semibold text-lg md:text-xl leading-relaxed text-slate-800 mt-2">{q.question}</p>
                <div className="flex items-center gap-1.5 mt-3 mb-6">
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-widest bg-slate-100 text-slate-500 border border-slate-200">
                        Source: Page {q.page}
                    </span>
                </div>

                <div className="flex flex-col gap-3 flex-1 justify-center">
                    {q.options.map((opt) => {
                        const letter = opt[0];
                        const isSelected = selected === letter;
                        return (
                            <button
                                key={opt}
                                onClick={() => setSelected(letter)}
                                className="w-full text-left px-5 py-4 rounded-xl text-[15px] transition-all duration-300 relative overflow-hidden group shadow-sm border"
                                style={{
                                    background: isSelected ? 'rgba(255,255,255,0.9)' : 'rgba(248, 250, 252, 0.8)',
                                    borderColor: isSelected ? 'rgba(6,182,212,0.6)' : 'rgba(0,0,0,0.06)',
                                    color: isSelected ? '#0891b2' : '#334155',
                                    fontWeight: isSelected ? '700' : '500',
                                    boxShadow: isSelected ? '0 4px 20px -5px rgba(6,182,212,0.15)' : 'none'
                                }}
                            >
                                {isSelected && <div className="absolute inset-0 bg-cyan-100/30 blur-md" />}
                                <span className="relative z-10">{opt}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Submit */}
            <button
                onClick={submitAnswer}
                disabled={!selected}
                className="btn-primary w-full py-4 rounded-2xl flex items-center justify-center gap-2 text-[15px] font-semibold tracking-wide disabled:opacity-50 disabled:scale-100 z-10 shadow-lg shadow-indigo-500/10 active:scale-[0.98] transition-all">
                {current + 1 === questions.length ? 'Finish Quiz' : 'Next Question'} <ChevronRight size={18} />
            </button>
        </div>
    );
}
