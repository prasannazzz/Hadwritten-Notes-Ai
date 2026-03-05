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
        <div className="flex flex-col items-center justify-center h-full gap-5 p-8" style={{ background: 'var(--bg)' }}>
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
                style={{ background: 'rgba(92,124,250,0.12)' }}>
                <Brain size={28} style={{ color: 'var(--brand)' }} />
            </div>
            <div className="text-center">
                <h2 className="text-lg font-bold">Adaptive Quiz</h2>
                <p className="text-sm mt-1 max-w-xs" style={{ color: 'var(--text-muted)' }}>
                    AI-generated questions from your notes. Difficulty adjusts based on your performance.
                </p>
            </div>
            <div className="flex gap-3 text-xs">
                {['easy', 'medium', 'hard'].map((d) => (
                    <span key={d} className="px-3 py-1.5 rounded-full font-semibold capitalize"
                        style={{ background: `${difficultyColor[d]}20`, color: difficultyColor[d], border: `1px solid ${difficultyColor[d]}40` }}>
                        {d}
                    </span>
                ))}
            </div>
            <button onClick={startQuiz} className="btn-primary px-8">
                Start Quiz
            </button>
        </div>
    );

    // ── LOADING ───────────────────────────────────────────────────────────────
    if (state === 'loading') return (
        <div className="flex flex-col items-center justify-center h-full gap-3" style={{ background: 'var(--bg)' }}>
            <Loader2 size={28} className="animate-spin" style={{ color: 'var(--brand)' }} />
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Generating questions…</p>
        </div>
    );

    // ── ERROR ─────────────────────────────────────────────────────────────────
    if (state === 'error') return (
        <div className="flex flex-col items-center gap-4 p-8" style={{ background: 'var(--bg)' }}>
            <p className="text-red-400 text-sm">{error}</p>
            <button onClick={startQuiz} className="btn-primary">Try Again</button>
        </div>
    );

    // ── REVIEW / RESULTS ──────────────────────────────────────────────────────
    if (state === 'review') {
        const pct = Math.round((correctCount / questions.length) * 100);
        return (
            <div className="flex flex-col p-5 gap-5 overflow-y-auto" style={{ background: 'var(--bg)' }}>
                {/* Score card */}
                <div className="card text-center py-6">
                    <Trophy size={32} className="mx-auto mb-2" style={{ color: pct >= 80 ? '#2dd4bf' : pct >= 50 ? '#f59e0b' : '#f87171' }} />
                    <p className="text-3xl font-bold">{pct}%</p>
                    <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                        {correctCount} / {questions.length} correct · {difficulty} difficulty
                    </p>
                    <div className="flex items-center gap-1.5 justify-center mt-2 text-xs"
                        style={{ color: 'var(--text-muted)' }}>
                        <TrendingUp size={12} />
                        {pct >= 80 ? 'Next quiz will be HARDER' : pct >= 50 ? 'Next quiz will be MEDIUM' : 'Keep practising!'}
                    </div>
                </div>

                {/* Per-question review */}
                {questions.map((q, i) => {
                    const correct = answers[i] === q.answer;
                    return (
                        <div key={q.id} className="card flex flex-col gap-2">
                            <div className="flex items-start gap-2">
                                {correct
                                    ? <CheckCircle size={16} className="flex-shrink-0 mt-0.5" style={{ color: '#2dd4bf' }} />
                                    : <XCircle size={16} className="flex-shrink-0 mt-0.5" style={{ color: '#f87171' }} />}
                                <p className="text-sm font-medium">{q.question}</p>
                            </div>
                            <div className="pl-6 flex flex-col gap-1">
                                {q.options.map((opt) => {
                                    const letter = opt[0];
                                    const isCorrect = letter === q.answer;
                                    const isYours = letter === answers[i];
                                    return (
                                        <p key={opt} className="text-xs"
                                            style={{
                                                color: isCorrect ? '#2dd4bf' : isYours && !isCorrect ? '#f87171' : 'var(--text-muted)',
                                                fontWeight: isCorrect ? '600' : '400',
                                            }}>
                                            {isCorrect ? '✓' : isYours ? '✗' : ' '} {opt}
                                        </p>
                                    );
                                })}
                                <p className="text-xs mt-1 italic" style={{ color: 'var(--text-muted)' }}>
                                    {q.explanation}
                                </p>
                            </div>
                        </div>
                    );
                })}

                <button onClick={startQuiz} className="btn-primary flex items-center gap-2 self-center">
                    <RefreshCw size={14} /> New Quiz (Adaptive)
                </button>
                <button onClick={restart} className="text-xs self-center underline" style={{ color: 'var(--text-muted)' }}>
                    Reset
                </button>
            </div>
        );
    }

    // ── ACTIVE QUIZ ───────────────────────────────────────────────────────────
    const q = questions[current];
    const progress = ((current) / questions.length) * 100;

    return (
        <div className="flex flex-col h-full p-5 gap-4" style={{ background: 'var(--bg)' }}>
            {/* Progress header */}
            <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
                <span>Question {current + 1} of {questions.length}</span>
                <span className="px-2 py-1 rounded-full capitalize font-semibold"
                    style={{ background: `${difficultyColor[q.difficulty] ?? '#5c7cfa'}20`, color: difficultyColor[q.difficulty] ?? 'var(--brand)' }}>
                    {q.difficulty}
                </span>
                <span>Score: {correctCount}/{current}</span>
            </div>
            {/* Progress bar */}
            <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-2)' }}>
                <div className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #5c7cfa, #91a7ff)' }} />
            </div>

            {/* Question */}
            <div className="card flex-1 flex flex-col gap-4">
                <p className="font-semibold text-sm leading-relaxed">{q.question}</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>— from page {q.page}</p>

                <div className="flex flex-col gap-2 mt-2">
                    {q.options.map((opt) => {
                        const letter = opt[0];
                        const isSelected = selected === letter;
                        return (
                            <button
                                key={opt}
                                onClick={() => setSelected(letter)}
                                className="w-full text-left px-4 py-3 rounded-xl text-sm transition-all duration-150"
                                style={{
                                    background: isSelected ? 'rgba(92,124,250,0.15)' : 'var(--surface-2)',
                                    border: `1px solid ${isSelected ? 'var(--brand)' : 'var(--border)'}`,
                                    color: isSelected ? 'var(--brand)' : 'var(--text)',
                                    fontWeight: isSelected ? '600' : '400',
                                }}
                            >
                                {opt}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Submit */}
            <button
                onClick={submitAnswer}
                disabled={!selected}
                className="btn-primary flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed">
                {current + 1 === questions.length ? 'Finish Quiz' : 'Next'} <ChevronRight size={16} />
            </button>
        </div>
    );
}
