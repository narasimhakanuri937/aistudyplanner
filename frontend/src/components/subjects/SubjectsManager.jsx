import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Plus,
  Trash2,
  CheckCircle2,
  Calendar,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Target,
  Zap,
  BookMarked,
  ArrowRight,
  Star,
  X,
  Check,
  Layers,
  ClipboardList,
  BadgeCheck,
} from 'lucide-react';
import { subjectService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

/* ─── Color options ──────────────────────────── */
const COLOR_PRESETS = [
  { hex: '#6366F1', name: 'Indigo' },
  { hex: '#8B5CF6', name: 'Purple' },
  { hex: '#EC4899', name: 'Pink' },
  { hex: '#3B82F6', name: 'Blue' },
  { hex: '#10B981', name: 'Emerald' },
  { hex: '#F59E0B', name: 'Amber' },
  { hex: '#EF4444', name: 'Red' },
  { hex: '#06B6D4', name: 'Cyan' },
];

/* ─── Quick-add preset topics per subject hint ─ */
const SUBJECT_HINTS = {
  math: ['Algebra', 'Calculus', 'Probability & Statistics', 'Linear Algebra', 'Number Theory'],
  physics: ['Mechanics', 'Thermodynamics', 'Electromagnetism', 'Optics', 'Modern Physics'],
  chemistry: ['Organic Chemistry', 'Inorganic Chemistry', 'Physical Chemistry', 'Electrochemistry'],
  biology: ['Cell Biology', 'Genetics', 'Evolution', 'Ecology', 'Human Physiology'],
  cs: ['Data Structures', 'Algorithms', 'Operating Systems', 'Networks', 'Databases'],
  default: ['Core Foundations', 'Advanced Concepts', 'Problem Solving', 'Revision & Practice'],
};

const getHints = (name = '') => {
  const lower = name.toLowerCase();
  if (lower.includes('math') || lower.includes('calculus') || lower.includes('algebra')) return SUBJECT_HINTS.math;
  if (lower.includes('physics')) return SUBJECT_HINTS.physics;
  if (lower.includes('chem')) return SUBJECT_HINTS.chemistry;
  if (lower.includes('bio')) return SUBJECT_HINTS.biology;
  if (lower.includes('cs') || lower.includes('computer') || lower.includes('programming')) return SUBJECT_HINTS.cs;
  return SUBJECT_HINTS.default;
};

/* ─── Difficulty auto-assign ─────────────────── */
const AUTO_DIFFICULTY = ['Hard', 'Medium', 'Easy', 'Hard', 'Medium'];

/* ─── Radial progress SVG ────────────────────── */
const RadialProgress = ({ pct, color, size = 56 }) => {
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="rotate-[-90deg]">
      <circle cx={size / 2} cy={size / 2} r={r} strokeWidth="4"
        stroke="rgba(255,255,255,0.06)" fill="none" />
      <circle cx={size / 2} cy={size / 2} r={r} strokeWidth="4"
        stroke={color} fill="none"
        strokeDasharray={circ}
        strokeDashoffset={circ - (pct / 100) * circ}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.6s ease' }} />
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle"
        fill="white" fontSize="11" fontWeight="800"
        className="rotate-90" style={{ rotate: '90deg', transformOrigin: 'center', transform: 'rotate(90deg)', transformBox: 'fill-box' }}>
        {pct}%
      </text>
    </svg>
  );
};

/* ══════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════ */
export const SubjectsManager = () => {
  const { fireConfetti, showToast } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [showModal, setShowModal] = useState(false);

  /* ── Form state ── */
  const [subjectName, setSubjectName] = useState('');
  const [topicsInput, setTopicsInput] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLOR_PRESETS[0].hex);
  const [examDate, setExamDate] = useState(
    new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]
  );
  const [targetScore, setTargetScore] = useState(90);
  const [saving, setSaving] = useState(false);
  const topicsRef = useRef(null);

  const fetchSubjects = async () => {
    try {
      setLoading(true);
      const res = await subjectService.list();
      setSubjects(res.data);
      if (res.data.length > 0 && !expandedId) setExpandedId(res.data[0].id);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchSubjects(); }, []);

  /* Parsed topic list from textarea */
  const parsedTopics = topicsInput
    .split('\n')
    .map(t => t.trim())
    .filter(t => t.length > 0);

  const openModal = () => {
    setSubjectName(''); setTopicsInput(''); setSelectedColor(COLOR_PRESETS[0].hex);
    setExamDate(new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]);
    setTargetScore(90); setShowModal(true);
  };

  const addHintTopic = (hint) => {
    const existing = topicsInput.trim();
    setTopicsInput(existing ? `${existing}\n${hint}` : hint);
    topicsRef.current?.focus();
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!subjectName.trim()) return;
    setSaving(true);
    const topics = parsedTopics.length > 0 ? parsedTopics : ['Core Foundations'];
    const topicObjs = topics.map((name, i) => ({
      id: '',
      name,
      difficulty: AUTO_DIFFICULTY[i % AUTO_DIFFICULTY.length],
      estimated_hours: 2.5,
      priority: i < 3 ? 'High' : 'Medium',
      is_completed: false,
      confidence_score: 50,
      notes: '',
    }));
    try {
      const res = await subjectService.create({
        name: subjectName.trim(),
        code: subjectName.trim().slice(0, 4).toUpperCase(),
        color: selectedColor,
        exam_date: examDate,
        target_score: parseInt(targetScore) || 90,
        topics: topicObjs,
      });
      setSubjects(prev => [...prev, res.data]);
      setExpandedId(res.data.id);
      setShowModal(false);
      fireConfetti();
      showToast(`📚 ${subjectName.trim()} added with ${topicObjs.length} topics!`);
    } catch (err) {
      showToast('Failed to create subject', 'error');
    } finally { setSaving(false); }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}" and all its sessions?`)) return;
    try {
      await subjectService.delete(id);
      setSubjects(prev => prev.filter(s => s.id !== id));
      showToast(`Deleted ${name}`);
    } catch { showToast('Failed to delete', 'error'); }
  };

  const handleToggleTopic = async (subjectId, topicId, current) => {
    try {
      await subjectService.updateTopic(subjectId, topicId, { is_completed: !current });
      setSubjects(prev => prev.map(sub => sub.id === subjectId
        ? { ...sub, topics: sub.topics.map(t => t.id === topicId ? { ...t, is_completed: !current } : t) }
        : sub
      ));
      if (!current) { fireConfetti(); showToast('Topic mastered! +50 XP ⭐'); }
    } catch { showToast('Could not update topic', 'error'); }
  };

  const handleConfidence = async (subjectId, topicId, score) => {
    try {
      await subjectService.updateTopic(subjectId, topicId, { confidence_score: score });
      setSubjects(prev => prev.map(sub => sub.id === subjectId
        ? { ...sub, topics: sub.topics.map(t => t.id === topicId ? { ...t, confidence_score: score } : t) }
        : sub
      ));
    } catch { console.error('Confidence update failed'); }
  };

  /* ── EMPTY STATE ────────────────────────────── */
  if (!loading && subjects.length === 0) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] animate-in fade-in duration-300">
      <div className="relative mb-8">
        <div className="w-32 h-32 rounded-full bg-gradient-to-br from-indigo-600/30 to-purple-600/30 flex items-center justify-center border border-indigo-500/20 shadow-2xl shadow-indigo-500/20">
          <BookMarked className="w-14 h-14 text-indigo-400" />
        </div>
        <div className="absolute -top-2 -right-2 w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg animate-bounce">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
      </div>
      <h2 className="text-3xl font-extrabold text-slate-100 mb-3 text-center">
        Start Your Study Plan
      </h2>
      <p className="text-slate-400 text-sm max-w-sm text-center mb-8 leading-relaxed">
        Add your subjects and topics — the AI will automatically build a personalized, adaptive day-by-day study schedule.
      </p>
      <button
        onClick={openModal}
        className="px-8 py-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-sm flex items-center gap-3 shadow-2xl shadow-indigo-600/40 hover:scale-105 hover:shadow-indigo-600/60 transition-all group"
      >
        <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
        Add Your First Subject
        <ArrowRight className="w-4 h-4" />
      </button>
      <p className="text-slate-600 text-xs mt-5">Takes less than 60 seconds to set up ⚡</p>
    </div>
  );

  return (
    <div className="space-y-5 animate-in fade-in duration-200">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4
                      bg-gradient-to-br from-slate-900/80 via-indigo-950/30 to-slate-900/80
                      rounded-3xl p-5 border border-indigo-500/20 backdrop-blur-xl shadow-xl shadow-indigo-900/20">
        <div>
          <h2 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            <span>Subjects &amp; Topics</span>
            {!loading && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 ml-1">
                {subjects.length} subjects
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Just enter your subject name and topics — AI handles the rest automatically.
          </p>
        </div>
        <button
          onClick={openModal}
          className="px-5 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all hover:scale-105 hover:shadow-indigo-600/50 group whitespace-nowrap"
        >
          <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform duration-300" />
          Add Subject
        </button>
      </div>

      {/* ── Subject Cards ── */}
      <div className="space-y-4">
        {loading ? (
          [1, 2, 3].map(i => (
            <div key={i} className="rounded-3xl bg-slate-900/50 border border-slate-800 p-5 h-24 animate-pulse" />
          ))
        ) : (
          subjects.map((sub) => {
            const isExpanded = expandedId === sub.id;
            const done = sub.topics.filter(t => t.is_completed).length;
            const total = sub.topics.length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;

            const daysToExam = sub.exam_date
              ? Math.max(0, Math.round((new Date(sub.exam_date) - Date.now()) / 86400000))
              : null;

            return (
              <div key={sub.id}
                className="rounded-3xl border overflow-hidden transition-all duration-300"
                style={{ borderColor: `${sub.color || '#6366F1'}30` }}
              >
                {/* Card top accent line */}
                <div className="h-1 w-full" style={{ backgroundColor: sub.color || '#6366F1' }} />

                {/* Subject Header */}
                <div
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4
                             bg-gradient-to-br from-slate-900/90 to-slate-950/90 cursor-pointer
                             hover:bg-slate-800/40 transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : sub.id)}
                >
                  <div className="flex items-center gap-4">
                    {/* Radial Progress */}
                    <div className="relative flex-shrink-0">
                      <RadialProgress pct={pct} color={sub.color || '#6366F1'} size={60} />
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-extrabold text-slate-100">{sub.name}</h3>
                        {sub.code && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md border"
                            style={{ color: sub.color, borderColor: `${sub.color}50`, backgroundColor: `${sub.color}15` }}>
                            {sub.code}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400 mt-1 flex-wrap">
                        <span className="flex items-center gap-1">
                          <ClipboardList className="w-3.5 h-3.5" />
                          {done}/{total} topics done
                        </span>
                        {daysToExam !== null && (
                          <span className={`flex items-center gap-1 font-semibold ${daysToExam <= 7 ? 'text-rose-400' : daysToExam <= 14 ? 'text-amber-400' : 'text-emerald-400'}`}>
                            <Calendar className="w-3.5 h-3.5" />
                            {daysToExam === 0 ? 'Exam today!' : `${daysToExam}d until exam`}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Target className="w-3.5 h-3.5 text-slate-500" />
                          Target: {sub.target_score}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <button
                      onClick={e => { e.stopPropagation(); handleDelete(sub.id, sub.name); }}
                      className="p-2 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className={`p-2 rounded-xl text-slate-400 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}>
                      <ChevronDown className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                {/* Expanded Topics */}
                {isExpanded && (
                  <div className="border-t px-5 pb-5 pt-4 bg-slate-950/50"
                    style={{ borderColor: `${sub.color || '#6366F1'}20` }}>

                    <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-3 pb-2 border-b border-slate-800">
                      <span className="flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5" />
                        Topics &amp; Confidence
                      </span>
                      <span>{total} topics · {done} mastered</span>
                    </div>

                    {sub.topics.length === 0 ? (
                      <p className="text-xs text-slate-500 italic py-2">No topics added yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {sub.topics.map((topic, idx) => (
                          <div key={topic.id}
                            className={`p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all duration-200 ${
                              topic.is_completed
                                ? 'bg-emerald-950/20 border-emerald-500/25'
                                : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => handleToggleTopic(sub.id, topic.id, topic.is_completed)}
                                className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
                                  topic.is_completed
                                    ? 'bg-emerald-500 text-slate-950'
                                    : 'border-2 border-slate-600 hover:border-indigo-400'
                                }`}
                              >
                                {topic.is_completed && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                              </button>

                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className={`text-xs font-bold ${topic.is_completed ? 'line-through text-slate-500' : 'text-slate-100'}`}>
                                    {topic.name}
                                  </span>
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    topic.difficulty === 'Hard'
                                      ? 'bg-rose-500/10 text-rose-300 border border-rose-500/20'
                                      : topic.difficulty === 'Medium'
                                      ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                                      : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                                  }`}>
                                    {topic.difficulty}
                                  </span>
                                  <span className="text-[10px] text-slate-500 font-mono">~{topic.estimated_hours}h</span>
                                </div>
                              </div>
                            </div>

                            {/* Confidence bar */}
                            <div className="flex items-center gap-3 self-end sm:self-center">
                              <div className="flex flex-col items-end gap-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] text-slate-400">Confidence</span>
                                  <span className="text-xs font-black" style={{ color: sub.color }}>{topic.confidence_score || 50}%</span>
                                </div>
                                <input
                                  type="range" min="0" max="100"
                                  value={topic.confidence_score || 50}
                                  onChange={e => handleConfidence(sub.id, topic.id, parseInt(e.target.value))}
                                  className="w-24 cursor-pointer"
                                  style={{ accentColor: sub.color || '#6366F1' }}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* ════════════════════════════════════════
          ADD SUBJECT MODAL
      ════════════════════════════════════════ */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-lg rounded-3xl border border-slate-700/60 shadow-2xl shadow-indigo-900/30 relative
                          bg-gradient-to-br from-slate-900 via-slate-900/95 to-indigo-950/50
                          max-h-[92vh] overflow-y-auto">

            {/* Modal header */}
            <div className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur-sm px-6 pt-6 pb-4 border-b border-slate-800 rounded-t-3xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg"
                    style={{ backgroundColor: `${selectedColor}25`, border: `1.5px solid ${selectedColor}60` }}>
                    <BookMarked className="w-5 h-5" style={{ color: selectedColor }} />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-100">Add New Subject</h3>
                    <p className="text-xs text-slate-400">Enter name + topics. AI does the rest.</p>
                  </div>
                </div>
                <button onClick={() => setShowModal(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-5">

              {/* Subject Name */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                  Subject Name *
                </label>
                <input
                  type="text" required autoFocus
                  value={subjectName}
                  onChange={e => setSubjectName(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-slate-800/80 border border-slate-700 text-slate-100
                             text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20
                             placeholder:text-slate-500 transition-all"
                  placeholder="e.g. Mathematics, Physics, Computer Science..."
                />
              </div>

              {/* Topics Textarea — the hero input */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                  Topics <span className="text-slate-500 font-normal normal-case">(one per line)</span>
                </label>
                <textarea
                  ref={topicsRef}
                  rows={6}
                  value={topicsInput}
                  onChange={e => setTopicsInput(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl bg-slate-800/80 border border-slate-700 text-slate-100
                             text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20
                             placeholder:text-slate-500 font-mono leading-relaxed resize-none transition-all"
                  placeholder={"Topic 1\nTopic 2\nTopic 3\n...\n\n(or click Quick-Add below ↓)"}
                />

                {/* Live topic count badge */}
                {parsedTopics.length > 0 && (
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      {parsedTopics.length} topic{parsedTopics.length > 1 ? 's' : ''} ready
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {parsedTopics.slice(0, 4).map((t, i) => (
                        <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/20">
                          {t.length > 18 ? t.slice(0, 18) + '…' : t}
                        </span>
                      ))}
                      {parsedTopics.length > 4 && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-700 text-slate-400">
                          +{parsedTopics.length - 4} more
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Quick-Add hint chips */}
                {subjectName.trim().length > 0 && (
                  <div className="mt-3">
                    <p className="text-[11px] text-slate-500 mb-1.5 flex items-center gap-1">
                      <Zap className="w-3 h-3 text-amber-400" /> Quick-add suggestions:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {getHints(subjectName).map((hint) => (
                        <button
                          type="button" key={hint}
                          onClick={() => addHintTopic(hint)}
                          disabled={parsedTopics.includes(hint)}
                          className={`text-[11px] px-3 py-1 rounded-full border transition-all ${
                            parsedTopics.includes(hint)
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 cursor-default'
                              : 'border-slate-700 bg-slate-800/50 text-slate-300 hover:border-indigo-500/60 hover:text-indigo-300 hover:bg-indigo-500/10'
                          }`}
                        >
                          {parsedTopics.includes(hint) ? <span className="flex items-center gap-1"><Check className="w-2.5 h-2.5" />{hint}</span> : `+ ${hint}`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Color + Exam Date row */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                    Color Tag
                  </label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {COLOR_PRESETS.map(c => (
                      <button type="button" key={c.hex}
                        onClick={() => setSelectedColor(c.hex)}
                        className={`w-7 h-7 rounded-full transition-all duration-150 ${
                          selectedColor === c.hex ? 'scale-125 ring-2 ring-white ring-offset-2 ring-offset-slate-900' : 'hover:scale-110'
                        }`}
                        style={{ backgroundColor: c.hex }}
                        title={c.name}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5 uppercase tracking-wider">
                    Exam Date
                  </label>
                  <input type="date" value={examDate}
                    onChange={e => setExamDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-100 text-xs
                               focus:outline-none focus:border-indigo-500 transition-all"
                  />
                </div>
              </div>

              {/* Target Score */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2 uppercase tracking-wider flex items-center justify-between">
                  <span>Target Score</span>
                  <span className="text-base font-black" style={{ color: selectedColor }}>{targetScore}%</span>
                </label>
                <input type="range" min="50" max="100" value={targetScore}
                  onChange={e => setTargetScore(e.target.value)}
                  className="w-full cursor-pointer"
                  style={{ accentColor: selectedColor }}
                />
                <div className="flex justify-between text-[10px] text-slate-500 mt-0.5">
                  <span>50% (Pass)</span><span>75% (Good)</span><span>100% (Perfect)</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)}
                  className="flex-1 py-3 rounded-2xl border border-slate-700 text-slate-400 hover:text-white hover:border-slate-600 text-sm font-semibold transition-all">
                  Cancel
                </button>
                <button type="submit" disabled={saving || !subjectName.trim()}
                  className="flex-1 py-3 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2 shadow-xl transition-all hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: `linear-gradient(135deg, ${selectedColor}, ${selectedColor}cc)`, boxShadow: `0 8px 24px ${selectedColor}40` }}>
                  {saving ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Create & Schedule
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
