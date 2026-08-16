import React, { useState, useEffect } from 'react';
import {
  FileText,
  Sparkles,
  Layers,
  Lightbulb,
  BookOpen,
  RotateCw,
  Check,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Copy,
  CheckCheck
} from 'lucide-react';
import { aiService, subjectService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export const NotesStudio = () => {
  const { fireConfetti, showToast } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [notesContent, setNotesContent] = useState('');
  const [summaryFormat, setSummaryFormat] = useState('detailed');

  // Active Summary Result
  const [activeSummary, setActiveSummary] = useState(null);
  const [activeTab, setActiveTab] = useState('flashcards'); // 'flashcards' or 'summary' or 'tips'

  // Flashcards Viewer State
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [masteredCards, setMasteredCards] = useState({});

  useEffect(() => {
    const init = async () => {
      try {
        const [subRes, notesRes] = await Promise.all([
          subjectService.list(),
          aiService.getNotesHistory(),
        ]);
        setSubjects(subRes.data);
        setHistory(notesRes.data);
        if (subRes.data.length > 0) {
          setSubjectName(subRes.data[0].name);
        }
        if (notesRes.data.length > 0) {
          setActiveSummary(notesRes.data[0]);
        }
      } catch (err) {
        console.error(err);
      }
    };
    init();
  }, []);

  const handleSummarize = async (e) => {
    e.preventDefault();
    if (!notesContent.trim() || !title.trim()) return;

    try {
      setLoading(true);
      const res = await aiService.summarizeNotes({
        title,
        subject_name: subjectName || 'General Studies',
        content: notesContent,
        generate_flashcards: true,
        summary_format: summaryFormat,
      });

      setActiveSummary(res.data);
      setHistory([res.data, ...history]);
      setCurrentCardIndex(0);
      setIsFlipped(false);
      setShowHint(false);
      setMasteredCards({});
      fireConfetti();
      showToast('Lecture summarized and flashcards created! 📑');
    } catch (err) {
      showToast('Failed to summarize notes', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCopySummary = () => {
    if (!activeSummary) return;
    navigator.clipboard.writeText(activeSummary.summary_markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    showToast('Summary copied to clipboard!');
  };

  const toggleMastered = (cardId) => {
    setMasteredCards((prev) => ({
      ...prev,
      [cardId]: !prev[cardId],
    }));
  };

  const loadSampleNotes = () => {
    setTitle('CAP Theorem & Distributed Consensus');
    setNotesContent(`Distributed systems cannot simultaneously provide all three guarantees: Consistency, Availability, and Partition Tolerance.
According to the CAP theorem by Eric Brewer:
1. Consistency (C): Every read receives the most recent write or an error.
2. Availability (A): Every non-failing node returns a response for all read and write requests without guaranteeing it contains the most recent write.
3. Partition Tolerance (P): The system continues to operate despite an arbitrary number of messages being dropped or delayed by the network between nodes.

In network partitions (P is non-negotiable in real-world distributed networks), systems must choose between CP (Consistent but unavailable during splits) or AP (Available but potentially stale).
PACELC theorem extends CAP: If there is a Partition (P), trade-off is between Availability (A) and Consistency (C); Else (E), trade-off is between Latency (L) and Consistency (C).`);
  };

  const flashcards = activeSummary?.flashcards || [];
  const currentCard = flashcards[currentCardIndex];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-5 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-400" />
              <span>AI Notes Summarizer & Flashcards Studio</span>
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase">
              Active Recall Studio
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Turn long textbook chapters and lecture transcripts into structured cheat sheets and 3D interactive flashcards.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Input Form (5 cols) */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-100 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span>Input Notes</span>
            </h3>
            <button
              type="button"
              onClick={loadSampleNotes}
              className="text-[11px] text-indigo-400 hover:text-indigo-300 font-semibold"
            >
              Insert Sample
            </button>
          </div>

          <form onSubmit={handleSummarize} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Subject
              </label>
              <select
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-indigo-500"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Note / Chapter Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-indigo-500"
                placeholder="e.g. Distributed Consensus & Raft Invariants"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Lecture Notes or Textbook Excerpt *
              </label>
              <textarea
                rows={7}
                required
                value={notesContent}
                onChange={(e) => setNotesContent(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-indigo-500 font-mono"
                placeholder="Paste lecture transcript, summary notes, or textbook definitions here..."
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
            >
              {loading ? (
                <span>Generating Summary & 3D Flashcards...</span>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Synthesize Notes & Flashcards</span>
                </>
              )}
            </button>
          </form>

          {/* History Snippets */}
          {history.length > 0 && (
            <div className="pt-3 border-t border-slate-800">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Recent Summaries:
              </span>
              <div className="space-y-1.5 mt-2 max-h-32 overflow-y-auto">
                {history.map((h, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setActiveSummary(h);
                      setCurrentCardIndex(0);
                      setIsFlipped(false);
                    }}
                    className={`w-full text-left p-2 rounded-xl text-xs flex items-center justify-between ${
                      activeSummary?.id === h.id
                        ? 'bg-indigo-600/20 text-indigo-200 border border-indigo-500/30'
                        : 'bg-slate-900/40 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    <span className="truncate max-w-[200px] font-medium">{h.title}</span>
                    <span className="text-[10px] text-slate-500">{h.subject_name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Output Studio & Flashcards (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {!activeSummary ? (
            <div className="glass-panel rounded-3xl p-12 text-center border border-slate-800 h-full flex flex-col items-center justify-center">
              <FileText className="w-12 h-12 text-indigo-400/40 mb-3" />
              <h4 className="text-base font-extrabold text-slate-200">No Note Selected</h4>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">
                Paste your lecture text on the left or click 'Insert Sample' to generate instant cheat sheets and active recall decks!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Output Sub-Tabs */}
              <div className="flex items-center justify-between glass-panel rounded-2xl p-1.5 border border-slate-800">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setActiveTab('flashcards')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      activeTab === 'flashcards'
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    🎴 3D Flashcards ({flashcards.length})
                  </button>
                  <button
                    onClick={() => setActiveTab('summary')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      activeTab === 'summary'
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    📑 Cheat Sheet
                  </button>
                  <button
                    onClick={() => setActiveTab('tips')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      activeTab === 'tips'
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    💡 Exam Traps
                  </button>
                </div>

                <button
                  onClick={handleCopySummary}
                  className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all text-xs flex items-center gap-1"
                  title="Copy formatted markdown"
                >
                  {copied ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>

              {/* Tab 1: 3D Flashcards Deck */}
              {activeTab === 'flashcards' && (
                <div className="glass-panel rounded-3xl p-6 border border-slate-800 space-y-5">
                  {flashcards.length === 0 ? (
                    <p className="text-xs text-slate-400">No flashcards generated for this note.</p>
                  ) : (
                    <>
                      <div className="flex items-center justify-between text-xs text-slate-400 font-semibold">
                        <span>
                          Card {currentCardIndex + 1} of {flashcards.length}
                        </span>
                        <span className="text-indigo-400">
                          {Object.values(masteredCards).filter(Boolean).length} / {flashcards.length} Mastered
                        </span>
                      </div>

                      {/* 3D Flip Card Container */}
                      <div
                        className="perspective-1000 w-full h-64 cursor-pointer"
                        onClick={() => setIsFlipped(!isFlipped)}
                      >
                        <div
                          className={`relative w-full h-full duration-500 transform-style-3d rounded-3xl border transition-all p-6 flex flex-col justify-between ${
                            isFlipped ? 'rotate-y-180 bg-purple-950/40 border-purple-500/40' : 'bg-indigo-950/30 border-indigo-500/40 shadow-xl'
                          }`}
                        >
                          {/* Front of Card */}
                          {!isFlipped ? (
                            <div className="h-full flex flex-col justify-between">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 uppercase tracking-wider">
                                  Question / Concept
                                </span>
                                <span className="text-[10px] text-slate-500 flex items-center gap-1">
                                  <RotateCw className="w-3 h-3" /> Click to reveal answer
                                </span>
                              </div>
                              <h4 className="text-base sm:text-lg font-bold text-slate-100 text-center my-auto">
                                {currentCard?.front}
                              </h4>
                              {currentCard?.hint && (
                                <div className="text-center">
                                  {showHint ? (
                                    <p className="text-xs text-amber-300 font-medium">
                                      💡 Hint: {currentCard.hint}
                                    </p>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setShowHint(true);
                                      }}
                                      className="text-[11px] text-amber-400 hover:text-amber-300 font-semibold underline"
                                    >
                                      Show Hint
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            /* Back of Card */
                            <div className="h-full flex flex-col justify-between rotate-y-180">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 uppercase tracking-wider">
                                  Answer / Key Synthesis
                                </span>
                                <span className="text-[10px] text-slate-500 flex items-center gap-1">
                                  <RotateCw className="w-3 h-3" /> Click to flip back
                                </span>
                              </div>
                              <p className="text-sm sm:text-base font-semibold text-purple-100 text-center my-auto leading-relaxed">
                                {currentCard?.back}
                              </p>
                              <div className="text-center">
                                <span className="text-[11px] text-slate-400 font-mono">
                                  Active Recall Checkpoint
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Card Controls */}
                      <div className="flex items-center justify-between pt-2">
                        <button
                          onClick={() => {
                            setCurrentCardIndex(Math.max(0, currentCardIndex - 1));
                            setIsFlipped(false);
                            setShowHint(false);
                          }}
                          disabled={currentCardIndex === 0}
                          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>

                        <button
                          onClick={() => toggleMastered(currentCard?.id)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                            masteredCards[currentCard?.id]
                              ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                              : 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-emerald-500/50'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                          <span>{masteredCards[currentCard?.id] ? 'Mastered!' : 'Mark as Mastered'}</span>
                        </button>

                        <button
                          onClick={() => {
                            setCurrentCardIndex(Math.min(flashcards.length - 1, currentCardIndex + 1));
                            setIsFlipped(false);
                            setShowHint(false);
                          }}
                          disabled={currentCardIndex === flashcards.length - 1}
                          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Tab 2: Cheat Sheet & Key Takeaways */}
              {activeTab === 'summary' && (
                <div className="glass-panel rounded-3xl p-6 border border-slate-800 space-y-4">
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-200 mb-2">
                      Key Takeaways & Core Notes:
                    </h4>
                    <ul className="space-y-2">
                      {activeSummary.key_takeaways.map((point, idx) => (
                        <li key={idx} className="text-xs text-slate-300 flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {activeSummary.formulae_and_definitions.length > 0 && (
                    <div className="pt-3 border-t border-slate-800">
                      <h4 className="text-xs font-bold text-slate-200 mb-2">
                        Formulae & Critical Definitions:
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {activeSummary.formulae_and_definitions.map((item, idx) => (
                          <div key={idx} className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
                            <p className="text-xs font-bold text-indigo-300">{item.term}</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{item.definition}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Exam Tips & Pitfalls */}
              {activeTab === 'tips' && (
                <div className="glass-panel rounded-3xl p-6 border border-slate-800 space-y-3">
                  <h4 className="text-sm font-extrabold text-amber-200 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-400" />
                    <span>High-Yield Exam Strategy & Common Traps:</span>
                  </h4>
                  <div className="space-y-2.5">
                    {activeSummary.high_yield_exam_tips.map((tip, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-2xl bg-amber-950/20 border border-amber-500/30 text-xs text-amber-100 flex items-start gap-3"
                      >
                        <span className="text-amber-400 font-black shrink-0">#{idx + 1}</span>
                        <span>{tip}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
