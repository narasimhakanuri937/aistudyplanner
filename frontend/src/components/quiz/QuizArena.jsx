import React, { useState, useEffect } from 'react';
import {
  BrainCircuit,
  Sparkles,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  RotateCcw,
  Zap,
  Award,
  ChevronRight,
  TrendingUp,
  AlertTriangle
} from 'lucide-react';
import { aiService, subjectService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export const QuizArena = () => {
  const { fireConfetti, showToast, refreshUser } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  // Generator Config State
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [questionCount, setQuestionCount] = useState(5);
  const [difficulty, setDifficulty] = useState('Medium');

  // Active Quiz State
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState({}); // questionId -> selectedIndex
  const [quizTimer, setQuizTimer] = useState(0);
  const [timerInterval, setTimerInterval] = useState(null);

  // Completed Result State
  const [quizResult, setQuizResult] = useState(null);

  useEffect(() => {
    const init = async () => {
      try {
        const [subRes, histRes] = await Promise.all([
          subjectService.list(),
          aiService.getQuizHistory(),
        ]);
        setSubjects(subRes.data);
        setHistory(histRes.data);
        if (subRes.data.length > 0) {
          setSelectedSubjectId(subRes.data[0].id);
        }
      } catch (err) {
        console.error(err);
      }
    };
    init();
  }, []);

  // Timer effect during active quiz
  useEffect(() => {
    if (activeQuiz && !quizResult) {
      const interval = setInterval(() => {
        setQuizTimer((prev) => prev + 1);
      }, 1000);
      setTimerInterval(interval);
      return () => clearInterval(interval);
    } else {
      if (timerInterval) clearInterval(timerInterval);
    }
  }, [activeQuiz, quizResult]);

  const handleGenerateQuiz = async () => {
    const sub = subjects.find((s) => s.id === selectedSubjectId);
    if (!sub) return;

    const topicNames = sub.topics.map((t) => t.name);

    try {
      setGenerating(true);
      const res = await aiService.generateQuiz({
        subject_id: sub.id,
        subject_name: sub.name,
        topic_names: topicNames.length > 0 ? topicNames : [sub.name],
        question_count: questionCount,
        difficulty: difficulty,
      });

      setActiveQuiz(res.data);
      setCurrentQuestionIndex(0);
      setUserAnswers({});
      setQuizTimer(0);
      setQuizResult(null);
      showToast('AI Practice Quiz ready! Good luck! 🎯');
    } catch (err) {
      showToast('Failed to generate quiz', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectOption = (questionId, optionIdx) => {
    setUserAnswers({
      ...userAnswers,
      [questionId]: optionIdx,
    });
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;

    try {
      setLoading(true);
      const res = await aiService.submitQuiz({
        quiz_id: activeQuiz.id,
        subject_name: activeQuiz.subject_name,
        answers: userAnswers,
        time_taken_seconds: quizTimer,
      });

      setQuizResult(res.data);
      setHistory([res.data, ...history]);
      refreshUser();

      if (res.data.score_percentage >= 80) {
        fireConfetti();
        showToast(`Outstanding! Scored ${res.data.score_percentage}%! +${res.data.xp_earned} XP ⭐`);
      } else {
        showToast(`Quiz completed! Scored ${res.data.score_percentage}%. Review explanations below.`);
      }
    } catch (err) {
      showToast('Failed to submit quiz', 'error');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remaining = secs % 60;
    return `${mins}:${remaining < 10 ? '0' : ''}${remaining}`;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-5 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
              <BrainCircuit className="w-5 h-5 text-indigo-400" />
              <span>AI Quiz Arena & Diagnostics</span>
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 uppercase">
              Active Recall Engine
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Test your conceptual understanding with AI-generated questions and automatic weak-area tagging.
          </p>
        </div>

        {activeQuiz && (
          <button
            onClick={() => {
              setActiveQuiz(null);
              setQuizResult(null);
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 transition-all flex items-center gap-1.5 self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New Quiz</span>
          </button>
        )}
      </div>

      {/* Screen 1: Quiz Configuration (If no active quiz) */}
      {!activeQuiz && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Generator Controls */}
          <div className="lg:col-span-2 glass-panel rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-100">
                  Configure Practice Quiz
                </h3>
                <p className="text-xs text-slate-400">
                  Select subject focus and diagnostic intensity
                </p>
              </div>
            </div>

            {/* Subject Select */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-2">
                Target Subject
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {subjects.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedSubjectId(sub.id)}
                    className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                      selectedSubjectId === sub.id
                        ? 'bg-indigo-600/20 border-indigo-500 shadow-lg shadow-indigo-500/10'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div
                      className="w-3 h-8 rounded-full"
                      style={{ backgroundColor: sub.color || '#6366F1' }}
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-200">{sub.name}</p>
                      <p className="text-[10px] text-slate-400">{sub.topics.length} Subtopics</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty & Count */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">
                  Question Count
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[3, 5, 10].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setQuestionCount(num)}
                      className={`py-2 rounded-xl border text-xs font-bold transition-all ${
                        questionCount === num
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      {num} MCQs
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-2">
                  Difficulty
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['Easy', 'Medium', 'Hard'].map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setDifficulty(diff)}
                      className={`py-2 rounded-xl border text-xs font-bold transition-all ${
                        difficulty === diff
                          ? 'bg-purple-600 text-white border-purple-500 shadow-md'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={handleGenerateQuiz}
              disabled={generating || subjects.length === 0}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-extrabold text-sm shadow-xl shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
            >
              {generating ? (
                <span>Synthesizing Diagnostic Questions...</span>
              ) : (
                <>
                  <BrainCircuit className="w-5 h-5" />
                  <span>Generate AI Quiz Arena</span>
                </>
              )}
            </button>
          </div>

          {/* Past History / Diagnostic Trends */}
          <div className="glass-panel rounded-3xl p-6 border border-slate-800 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-100 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>Past Performance</span>
            </h3>

            {history.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No quizzes taken yet. Complete your first practice test above!</p>
            ) : (
              <div className="space-y-3 max-h-[380px] overflow-y-auto">
                {history.map((h, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-200 truncate max-w-[150px]">
                        {h.subject_name}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {h.correct_count}/{h.total_questions} Correct • +{h.xp_earned} XP
                      </p>
                    </div>
                    <span
                      className={`text-xs font-black px-2.5 py-1 rounded-xl ${
                        h.score_percentage >= 80
                          ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                          : h.score_percentage >= 60
                          ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/30'
                          : 'bg-rose-500/10 text-rose-300 border border-rose-500/30'
                      }`}
                    >
                      {h.score_percentage}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Screen 2: Active Interactive Quiz Taking */}
      {activeQuiz && !quizResult && (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-6 max-w-3xl mx-auto">
          {/* Header Progress & Timer */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <span className="text-xs font-bold text-indigo-400">{activeQuiz.subject_name}</span>
              <h3 className="text-base font-extrabold text-slate-100">
                Question {currentQuestionIndex + 1} of {activeQuiz.questions.length}
              </h3>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-xs font-mono font-bold">
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              <span>{formatTime(quizTimer)}</span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300"
              style={{
                width: `${((currentQuestionIndex + 1) / activeQuiz.questions.length) * 100}%`,
              }}
            />
          </div>

          {/* Current Question */}
          {activeQuiz.questions[currentQuestionIndex] && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-indigo-950/20 border border-indigo-800/30">
                <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-wider">
                  Topic: {activeQuiz.questions[currentQuestionIndex].topic_tag}
                </span>
                <p className="text-sm sm:text-base font-bold text-slate-100 mt-1 leading-relaxed">
                  {activeQuiz.questions[currentQuestionIndex].question}
                </p>
              </div>

              {/* Options */}
              <div className="space-y-2.5">
                {activeQuiz.questions[currentQuestionIndex].options.map((opt, optIdx) => {
                  const qId = activeQuiz.questions[currentQuestionIndex].id;
                  const isSelected = userAnswers[qId] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() => handleSelectOption(qId, optIdx)}
                      className={`w-full p-4 rounded-2xl border text-left transition-all flex items-center gap-3.5 ${
                        isSelected
                          ? 'bg-indigo-600/30 border-indigo-500 text-slate-100 font-semibold shadow-lg shadow-indigo-500/10'
                          : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${
                          isSelected ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}
                      </div>
                      <span className="text-xs sm:text-sm">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
            <button
              onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
              disabled={currentQuestionIndex === 0}
              className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-xs font-semibold disabled:opacity-40"
            >
              Previous
            </button>

            {currentQuestionIndex < activeQuiz.questions.length - 1 ? (
              <button
                onClick={() => setCurrentQuestionIndex(currentQuestionIndex + 1)}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/20"
              >
                Next Question
              </button>
            ) : (
              <button
                onClick={handleSubmitQuiz}
                disabled={loading}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 flex items-center gap-2"
              >
                <Award className="w-4 h-4" />
                <span>Submit & View Diagnostic Score</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Screen 3: Diagnostic Results Scorecard */}
      {quizResult && (
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-6 max-w-3xl mx-auto animate-in zoom-in-95 duration-200">
          {/* Result Banner */}
          <div className="text-center space-y-2 pb-4 border-b border-slate-800">
            <div className="w-16 h-16 rounded-3xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 mx-auto flex items-center justify-center">
              <Award className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-black text-slate-100">
              Quiz Diagnostic Complete!
            </h3>
            <p className="text-xs text-slate-400">
              Subject: <span className="font-semibold text-slate-200">{quizResult.subject_name}</span>
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 text-center">
              <span className="text-2xl font-black text-indigo-400">
                {quizResult.score_percentage}%
              </span>
              <p className="text-[10px] text-slate-400 uppercase font-semibold mt-1">Accuracy</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 text-center">
              <span className="text-2xl font-black text-emerald-400">
                {quizResult.correct_count}/{quizResult.total_questions}
              </span>
              <p className="text-[10px] text-slate-400 uppercase font-semibold mt-1">Correct</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 text-center">
              <span className="text-2xl font-black text-amber-400">
                +{quizResult.xp_earned}
              </span>
              <p className="text-[10px] text-slate-400 uppercase font-semibold mt-1">XP Earned</p>
            </div>
          </div>

          {/* Weak Topics Tagged */}
          {quizResult.weak_topics_flagged.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/30 space-y-1.5">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-bold">
                <AlertTriangle className="w-4 h-4" />
                <span>Weak Topics Flagged for Revision:</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {quizResult.weak_topics_flagged.map((wt, i) => (
                  <span
                    key={i}
                    className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-200 border border-amber-500/30"
                  >
                    🎯 {wt}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Question Explanations Breakdown */}
          <div className="space-y-4">
            <h4 className="text-sm font-extrabold text-slate-200">
              Detailed Question Explanations:
            </h4>
            {quizResult.question_breakdown.map((q, i) => (
              <div
                key={i}
                className={`p-4 rounded-2xl border space-y-2 ${
                  q.is_correct
                    ? 'bg-emerald-950/15 border-emerald-500/30'
                    : 'bg-rose-950/15 border-rose-500/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-slate-200">
                    Q{i + 1}: {q.question}
                  </span>
                  {q.is_correct ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                </div>

                <div className="text-xs space-y-1">
                  <p className="text-emerald-400 font-semibold">
                    ✓ Correct Answer: {q.options[q.correct_index]}
                  </p>
                  {!q.is_correct && q.selected_index !== -1 && (
                    <p className="text-rose-400">
                      ✗ Your Choice: {q.options[q.selected_index]}
                    </p>
                  )}
                  <p className="text-slate-300 text-[11px] leading-relaxed pt-1 bg-slate-900/60 p-2.5 rounded-xl">
                    💡 <span className="font-semibold text-slate-200">Explanation:</span> {q.explanation}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center pt-2">
            <button
              onClick={() => {
                setActiveQuiz(null);
                setQuizResult(null);
              }}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition-all"
            >
              Take Another Practice Quiz
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
