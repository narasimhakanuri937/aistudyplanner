import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles, Plus, Trash2, ArrowRight, BookOpen,
  Zap, CheckCircle2, Loader2, X, ChevronRight,
  GraduationCap, Calendar, Clock, Star, Target,
  Brain, FlameIcon, Layers
} from 'lucide-react';
import { subjectService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

/* ─── Color palette ─────────────────────────── */
const COLORS = [
  { hex: '#6366F1', name: 'Indigo', light: 'rgba(99,102,241,0.15)' },
  { hex: '#8B5CF6', name: 'Purple', light: 'rgba(139,92,246,0.15)' },
  { hex: '#EC4899', name: 'Pink', light: 'rgba(236,72,153,0.15)' },
  { hex: '#3B82F6', name: 'Blue', light: 'rgba(59,130,246,0.15)' },
  { hex: '#10B981', name: 'Emerald', light: 'rgba(16,185,129,0.15)' },
  { hex: '#F59E0B', name: 'Amber', light: 'rgba(245,158,11,0.15)' },
  { hex: '#EF4444', name: 'Red', light: 'rgba(239,68,68,0.15)' },
  { hex: '#06B6D4', name: 'Cyan', light: 'rgba(6,182,212,0.15)' },
];

/* ─── Topic suggestions by subject keyword ─── */
const SUGGESTIONS = {
  math:    ['Algebra & Equations', 'Calculus (Differentiation)', 'Calculus (Integration)', 'Probability & Statistics', 'Linear Algebra', 'Trigonometry', 'Number Theory'],
  physics: ['Mechanics & Motion', 'Thermodynamics', 'Electromagnetism', 'Optics & Light', 'Modern Physics', 'Waves & Oscillations', 'Nuclear Physics'],
  chem:    ['Organic Reactions', 'Inorganic Chemistry', 'Physical Chemistry', 'Electrochemistry', 'Chemical Bonding', 'Thermochemistry', 'Spectroscopy'],
  bio:     ['Cell Biology', 'Genetics & Heredity', 'Evolution', 'Human Physiology', 'Ecology', 'Molecular Biology', 'Biochemistry'],
  cs:      ['Data Structures', 'Algorithms & Complexity', 'Operating Systems', 'Computer Networks', 'Databases', 'Software Engineering', 'Machine Learning'],
  econ:    ['Microeconomics', 'Macroeconomics', 'Market Structures', 'Fiscal Policy', 'International Trade', 'Economic Growth', 'Game Theory'],
  history: ['Ancient Civilizations', 'Medieval Period', 'Industrial Revolution', 'World War I', 'World War II', 'Cold War', 'Modern History'],
  english: ['Grammar & Syntax', 'Essay Writing', 'Literature Analysis', 'Poetry', 'Comprehension', 'Vocabulary', 'Rhetoric'],
  default: ['Core Concepts', 'Key Theories', 'Problem Solving', 'Case Studies', 'Advanced Topics', 'Revision & Practice', 'Past Paper Analysis'],
};

const getSuggestions = (name = '') => {
  const n = name.toLowerCase();
  if (n.includes('math') || n.includes('calc') || n.includes('algebra') || n.includes('stat')) return SUGGESTIONS.math;
  if (n.includes('phys')) return SUGGESTIONS.physics;
  if (n.includes('chem')) return SUGGESTIONS.chem;
  if (n.includes('bio') || n.includes('life')) return SUGGESTIONS.bio;
  if (n.includes('cs') || n.includes('comput') || n.includes('program') || n.includes('code')) return SUGGESTIONS.cs;
  if (n.includes('econ') || n.includes('business') || n.includes('finance')) return SUGGESTIONS.econ;
  if (n.includes('hist')) return SUGGESTIONS.history;
  if (n.includes('eng') || n.includes('literature') || n.includes('write')) return SUGGESTIONS.english;
  return SUGGESTIONS.default;
};

/* ─── Difficulty rotation ────────────────────── */
const DIFFS = ['Hard', 'Medium', 'Easy', 'Hard', 'Medium', 'Easy', 'Hard'];

/* ─── Star field decoration ─────────────────── */
const Stars = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none">
    {Array.from({ length: 30 }).map((_, i) => (
      <div key={i} className="star"
        style={{
          width: `${Math.random() * 2 + 1}px`,
          height: `${Math.random() * 2 + 1}px`,
          left: `${Math.random() * 100}%`,
          top: `${Math.random() * 100}%`,
          '--dur': `${Math.random() * 3 + 2}s`,
          '--delay': `${Math.random() * 3}s`,
          '--min-op': 0.1,
          '--max-op': 0.6,
        }}
      />
    ))}
  </div>
);

/* ══════════════════════════════════════════════
   QUICK SETUP WIZARD
═══════════════════════════════════════════════ */
export const QuickSetupWizard = ({ onComplete }) => {
  const { fireConfetti, showToast } = useAuth();
  const [step, setStep] = useState(0); // 0=hero, 1=wizard, 2=generating, 3=done
  const [subjects, setSubjects] = useState([
    { id: Date.now(), name: '', topics: '', color: COLORS[0].hex, examDate: '', examDays: 14 },
  ]);
  const [generatedCount, setGeneratedCount] = useState(0);
  const [saveProgress, setSaveProgress] = useState([]);
  const inputRefs = useRef([]);

  const addSubject = () => {
    const next = COLORS[subjects.length % COLORS.length];
    setSubjects(prev => [...prev, {
      id: Date.now() + Math.random(),
      name: '',
      topics: '',
      color: next.hex,
      examDate: '',
      examDays: 14,
    }]);
  };

  const removeSubject = (id) => {
    if (subjects.length === 1) return;
    setSubjects(prev => prev.filter(s => s.id !== id));
  };

  const updateSubject = (id, field, value) => {
    setSubjects(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const addSuggestion = (subjectId, tip) => {
    setSubjects(prev => prev.map(s => {
      if (s.id !== subjectId) return s;
      const existing = s.topics.trim();
      const lines = existing ? existing.split('\n').map(t => t.trim()) : [];
      if (lines.includes(tip)) return s;
      return { ...s, topics: existing ? `${existing}\n${tip}` : tip };
    }));
  };

  const validSubjects = subjects.filter(s => s.name.trim() && s.topics.trim());

  const handleGenerate = async () => {
    if (validSubjects.length === 0) {
      showToast('Please add at least one subject with topics', 'error');
      return;
    }
    setStep(2);
    setSaveProgress([]);
    let created = 0;

    for (const sub of validSubjects) {
      const topicLines = sub.topics.split('\n').map(t => t.trim()).filter(Boolean);
      const topicObjs = topicLines.map((name, i) => ({
        id: '',
        name,
        difficulty: DIFFS[i % DIFFS.length],
        estimated_hours: 2.5,
        priority: i < Math.ceil(topicLines.length / 2) ? 'High' : 'Medium',
        is_completed: false,
        confidence_score: 50,
        notes: '',
      }));

      const examDate = sub.examDate || new Date(Date.now() + sub.examDays * 86400000).toISOString().split('T')[0];

      try {
        await subjectService.create({
          name: sub.name.trim(),
          code: sub.name.trim().slice(0, 4).toUpperCase(),
          color: sub.color,
          exam_date: examDate,
          target_score: 85,
          topics: topicObjs.length > 0 ? topicObjs : [
            { id: '', name: 'Core Foundations', difficulty: 'Medium', estimated_hours: 2, priority: 'High', is_completed: false, confidence_score: 50 }
          ],
        });
        created++;
        setSaveProgress(prev => [...prev, { name: sub.name, ok: true }]);
      } catch {
        setSaveProgress(prev => [...prev, { name: sub.name, ok: false }]);
      }
      await new Promise(r => setTimeout(r, 400));
    }

    setGeneratedCount(created);
    await new Promise(r => setTimeout(r, 800));
    setStep(3);
    fireConfetti();
    showToast(`🎉 ${created} subject${created > 1 ? 's' : ''} added! Your study plan is ready.`);
  };

  /* ─── HERO STEP ────────────────────────────── */
  if (step === 0) return (
    <div className="relative min-h-[calc(100vh-72px)] flex flex-col items-center justify-center px-4 overflow-hidden">
      <Stars />

      {/* Gradient orbs */}
      <div className="mesh-orb w-96 h-96 bg-indigo-600/20 top-[-80px] left-[-80px]" />
      <div className="mesh-orb w-72 h-72 bg-purple-600/15 bottom-[-40px] right-[-40px]" style={{ animationDelay: '3s' }} />

      {/* Main hero card */}
      <div className="relative z-10 max-w-2xl w-full text-center animate-in">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 text-xs font-semibold mb-8 backdrop-blur-sm float">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
          AI-Powered Adaptive Study Planner
        </div>

        {/* Heading */}
        <h1 className="text-5xl sm:text-6xl font-black leading-tight mb-6">
          <span className="text-grad-white">Study Smarter,</span>
          <br />
          <span className="text-grad">Not Harder</span>
        </h1>

        <p className="text-slate-400 text-lg sm:text-xl leading-relaxed max-w-xl mx-auto mb-10">
          Just enter your <span className="text-indigo-300 font-semibold">subject names</span> and <span className="text-purple-300 font-semibold">topics</span> — AI generates your complete day-by-day personalized study schedule in seconds.
        </p>

        {/* Feature pills */}
        <div className="flex flex-wrap justify-center gap-3 mb-12">
          {[
            { icon: Brain, text: 'AI Study Plan', color: 'indigo' },
            { icon: Zap, text: 'Instant Schedule', color: 'purple' },
            { icon: Target, text: 'Smart Quizzes', color: 'pink' },
            { icon: FlameIcon, text: 'XP & Streaks', color: 'amber' },
          ].map(({ icon: Icon, text, color }) => (
            <div key={text} className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border
              bg-${color}-500/10 border-${color}-500/25 text-${color}-300`}>
              <Icon className="w-3.5 h-3.5" />
              {text}
            </div>
          ))}
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => setStep(1)}
            className="group px-8 py-4 rounded-2xl grad-hero text-white font-bold text-base
                       shadow-2xl glow-btn transition-all hover:scale-105 flex items-center justify-center gap-3"
          >
            <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
            Create My Study Plan
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        {/* Social proof */}
        <p className="text-slate-600 text-xs mt-6">
          ✨ Takes less than 2 minutes to set up · No credit card needed
        </p>
      </div>

      {/* Floating preview cards */}
      <div className="absolute right-4 top-20 hidden xl:block float-slow opacity-70">
        <div className="glass-card rounded-2xl p-4 w-52 border border-indigo-500/20">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-3 h-3 rounded-full bg-indigo-500" />
            <span className="text-xs font-bold text-slate-200">Mathematics</span>
          </div>
          <div className="space-y-1.5">
            {['Calculus', 'Algebra', 'Statistics'].map(t => (
              <div key={t} className="flex items-center gap-2">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span className="text-[11px] text-slate-400">{t}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500" />
          </div>
        </div>
      </div>

      <div className="absolute left-4 bottom-20 hidden xl:block float-delayed opacity-70">
        <div className="glass-card rounded-2xl p-4 w-52 border border-purple-500/20">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs font-bold text-slate-200">Today's Plan</span>
          </div>
          <div className="space-y-1.5">
            {['09:00 — Calculus (45m)', '11:00 — Physics (60m)', '15:00 — Quiz Review'].map(t => (
              <p key={t} className="text-[10px] text-slate-400">{t}</p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  /* ─── GENERATING STEP ──────────────────────── */
  if (step === 2) return (
    <div className="min-h-[calc(100vh-72px)] flex items-center justify-center">
      <div className="text-center max-w-sm animate-in">
        <div className="relative w-24 h-24 mx-auto mb-8">
          <div className="absolute inset-0 rounded-full grad-hero opacity-20 animate-ping" />
          <div className="relative w-24 h-24 rounded-full grad-hero flex items-center justify-center shadow-2xl glow-primary">
            <Sparkles className="w-10 h-10 text-white" />
          </div>
        </div>

        <h2 className="text-2xl font-extrabold text-slate-100 mb-2">Building Your Study Plan</h2>
        <p className="text-slate-400 text-sm mb-8">AI is setting up your personalized schedule…</p>

        <div className="space-y-2 text-left max-w-xs mx-auto">
          {validSubjects.map((sub, i) => {
            const prog = saveProgress.find(p => p.name === sub.name);
            return (
              <div key={sub.id} className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: sub.color }} />
                <span className="text-sm text-slate-300 flex-1">{sub.name}</span>
                {prog ? (
                  prog.ok
                    ? <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    : <X className="w-4 h-4 text-rose-400" />
                ) : (
                  <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  /* ─── DONE STEP ────────────────────────────── */
  if (step === 3) return (
    <div className="min-h-[calc(100vh-72px)] flex items-center justify-center">
      <div className="text-center max-w-md animate-in">
        <div className="w-24 h-24 mx-auto mb-8 rounded-full bg-emerald-500/20 border-2 border-emerald-500/40
                        flex items-center justify-center glow-emerald">
          <CheckCircle2 className="w-12 h-12 text-emerald-400" />
        </div>
        <h2 className="text-3xl font-extrabold text-slate-100 mb-3">
          🎉 Study Plan Ready!
        </h2>
        <p className="text-slate-400 mb-8">
          <span className="text-emerald-400 font-bold">{generatedCount} subject{generatedCount > 1 ? 's' : ''}</span> saved.
          Your adaptive AI schedule is live.
        </p>
        <button
          onClick={onComplete}
          className="px-8 py-4 rounded-2xl grad-hero text-white font-bold flex items-center gap-3 mx-auto shadow-2xl glow-btn hover:scale-105 transition-all"
        >
          <GraduationCap className="w-5 h-5" />
          Open My Dashboard
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );

  /* ─── WIZARD STEP ──────────────────────────── */
  return (
    <div className="relative min-h-[calc(100vh-72px)] py-8 px-4">
      <Stars />

      <div className="relative z-10 max-w-3xl mx-auto">

        {/* Wizard header */}
        <div className="text-center mb-8 animate-in">
          <h2 className="text-3xl font-extrabold text-grad-white mb-2">Add Your Subjects</h2>
          <p className="text-slate-400 text-sm">
            Enter subject names and topics — one topic per line. AI handles difficulty, scheduling, and quizzes automatically.
          </p>
        </div>

        {/* Subject cards */}
        <div className="space-y-5 mb-6">
          {subjects.map((sub, idx) => {
            const parsedTopics = sub.topics.split('\n').map(t => t.trim()).filter(Boolean);
            const suggestions = getSuggestions(sub.name);
            const col = COLORS.find(c => c.hex === sub.color) || COLORS[0];

            return (
              <div key={sub.id}
                className="animate-in rounded-3xl overflow-hidden border transition-all duration-300"
                style={{ borderColor: `${sub.color}35` }}>
                {/* Top accent bar */}
                <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${sub.color}, ${sub.color}80)` }} />

                <div className="p-6" style={{ background: `linear-gradient(135deg, rgba(14,18,32,0.95), rgba(10,14,26,0.98))` }}>

                  {/* Card header */}
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm text-white shadow-lg"
                        style={{ background: `linear-gradient(135deg, ${sub.color}, ${sub.color}aa)`, boxShadow: `0 4px 16px ${sub.color}40` }}>
                        {idx + 1}
                      </div>
                      <span className="text-sm font-bold text-slate-300">
                        {sub.name.trim() || `Subject ${idx + 1}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {parsedTopics.length > 0 && (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                          style={{ background: `${sub.color}20`, color: sub.color, border: `1px solid ${sub.color}40` }}>
                          {parsedTopics.length} topics
                        </span>
                      )}
                      {subjects.length > 1 && (
                        <button onClick={() => removeSubject(sub.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-all">
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    {/* Left: Subject name + Color + Exam */}
                    <div className="space-y-4">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 block">
                          Subject Name *
                        </label>
                        <input
                          ref={el => inputRefs.current[idx] = el}
                          type="text"
                          value={sub.name}
                          onChange={e => updateSubject(sub.id, 'name', e.target.value)}
                          className="w-full px-4 py-3 rounded-2xl glass-input text-slate-100 text-sm placeholder:text-slate-600"
                          placeholder="e.g. Mathematics, Physics, CS…"
                          autoFocus={idx === subjects.length - 1}
                        />
                      </div>

                      {/* Color picker */}
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2 block">
                          Colour Tag
                        </label>
                        <div className="flex items-center gap-2 flex-wrap">
                          {COLORS.map(c => (
                            <button key={c.hex} type="button"
                              onClick={() => updateSubject(sub.id, 'color', c.hex)}
                              className={`w-7 h-7 rounded-full transition-all duration-200 ${sub.color === c.hex ? 'scale-125 ring-2 ring-white ring-offset-2 ring-offset-[#0a0e1a]' : 'hover:scale-110'}`}
                              style={{ backgroundColor: c.hex }}
                              title={c.name}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Exam date */}
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 block">
                          Exam Date <span className="text-slate-600 normal-case font-normal">(optional)</span>
                        </label>
                        <input
                          type="date"
                          value={sub.examDate}
                          onChange={e => updateSubject(sub.id, 'examDate', e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl glass-input text-slate-300 text-sm"
                        />
                        {!sub.examDate && (
                          <div className="mt-2">
                            <p className="text-[11px] text-slate-500 mb-1.5">Or set days from today:</p>
                            <div className="flex gap-2">
                              {[7, 14, 21, 30].map(d => (
                                <button key={d} type="button"
                                  onClick={() => updateSubject(sub.id, 'examDays', d)}
                                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${sub.examDays === d
                                    ? 'text-white shadow-sm'
                                    : 'border border-slate-700 text-slate-400 hover:border-slate-500'}`}
                                  style={sub.examDays === d ? { background: sub.color, boxShadow: `0 2px 8px ${sub.color}50` } : {}}>
                                  {d}d
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Topics textarea + suggestions */}
                    <div className="space-y-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 block">
                          Topics *  <span className="text-slate-600 normal-case font-normal">— one per line</span>
                        </label>
                        <textarea
                          rows={6}
                          value={sub.topics}
                          onChange={e => updateSubject(sub.id, 'topics', e.target.value)}
                          className="w-full px-4 py-3 rounded-2xl glass-input text-slate-100 text-sm placeholder:text-slate-600 font-mono leading-relaxed resize-none"
                          placeholder={"Topic One\nTopic Two\nTopic Three\n…"}
                        />
                      </div>

                      {/* Topic pills live preview */}
                      {parsedTopics.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {parsedTopics.map((t, i) => (
                            <span key={i} className="topic-chip" style={{ borderColor: `${sub.color}40`, background: `${sub.color}15`, color: sub.color }}>
                              {t.length > 20 ? t.slice(0, 20) + '…' : t}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Smart suggestions */}
                      {sub.name.trim().length >= 2 && (
                        <div>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 mb-1.5">
                            <Zap className="w-3 h-3 text-amber-400" /> Quick-add:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {suggestions.map(hint => {
                              const added = parsedTopics.includes(hint);
                              return (
                                <button key={hint} type="button"
                                  onClick={() => addSuggestion(sub.id, hint)}
                                  disabled={added}
                                  className={`text-[11px] px-3 py-1 rounded-full border transition-all duration-150 ${added
                                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 cursor-default'
                                    : 'border-slate-700 bg-slate-800/40 text-slate-400 hover:text-indigo-300 hover:border-indigo-500/50 hover:bg-indigo-500/10'}`}>
                                  {added ? `✓ ${hint}` : `+ ${hint}`}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add another subject */}
        <button
          onClick={addSubject}
          className="w-full py-3.5 rounded-2xl border-2 border-dashed border-slate-700 hover:border-indigo-500/60
                     text-slate-500 hover:text-indigo-300 text-sm font-semibold flex items-center justify-center gap-2
                     transition-all hover:bg-indigo-500/5 group mb-8"
        >
          <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
          Add Another Subject
        </button>

        {/* Summary + Generate */}
        <div className="glass-card rounded-3xl p-6 border border-indigo-500/20">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-slate-100 text-lg mb-1">Ready to Generate?</h3>
              <p className="text-slate-400 text-sm">
                <span className="text-indigo-300 font-bold">{validSubjects.length}</span> subject{validSubjects.length !== 1 ? 's' : ''} · {' '}
                <span className="text-purple-300 font-bold">
                  {validSubjects.reduce((acc, s) => acc + s.topics.split('\n').filter(t => t.trim()).length, 0)}
                </span> topics detected
              </p>
            </div>
            <div className="flex gap-3 w-full sm:w-auto">
              <button
                onClick={() => setStep(0)}
                className="px-4 py-3 rounded-xl border border-slate-700 text-slate-400 hover:text-white text-sm font-semibold transition-all">
                ← Back
              </button>
              <button
                onClick={handleGenerate}
                disabled={validSubjects.length === 0}
                className="flex-1 sm:flex-none px-8 py-3 rounded-2xl grad-hero text-white font-bold text-sm
                           flex items-center justify-center gap-2 shadow-2xl glow-btn hover:scale-105 transition-all
                           disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                <Sparkles className="w-4 h-4" />
                Generate Study Plan
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
