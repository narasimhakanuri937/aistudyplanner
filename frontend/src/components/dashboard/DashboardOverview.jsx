import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Flame,
  CheckCircle2,
  Clock,
  BookOpen,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  Timer,
  Play,
  RotateCcw,
  Calendar,
  Zap,
  Target
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { analyticsService, scheduleService, subjectService } from '../../services/api';

export const DashboardOverview = ({ onSelectTab, onStartPomodoroTask }) => {
  const { user, fireConfetti, showToast } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [todaySessions, setTodaySessions] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [analyticsRes, scheduleRes] = await Promise.all([
        analyticsService.getOverview(),
        scheduleService.getSchedule()
      ]);
      setAnalytics(analyticsRes.data);
      
      // Filter today's sessions
      const todayStr = new Date().toISOString().split('T')[0];
      const today = scheduleRes.data.filter((s) => s.date === todayStr);
      setTodaySessions(today);
    } catch (err) {
      console.error('Failed to load dashboard metrics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleToggleSession = async (session) => {
    const newStatus = !session.is_completed;
    try {
      await scheduleService.updateSession(session.id, { is_completed: newStatus });
      setTodaySessions((prev) =>
        prev.map((s) => (s.id === session.id ? { ...s, is_completed: newStatus } : s))
      );
      if (newStatus) {
        fireConfetti();
        showToast(`Completed "${session.topic_name}"! +40 XP ⭐`);
      }
      // Refresh metrics in background
      analyticsService.getOverview().then((res) => setAnalytics(res.data));
    } catch (err) {
      showToast('Could not update session status', 'error');
    }
  };

  if (loading && !analytics) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
          <p className="text-xs text-slate-400 font-medium">Calibrating your adaptive study flight path...</p>
        </div>
      </div>
    );
  }

  const readiness = analytics?.readiness_score || 72;
  const readinessColor =
    readiness >= 80 ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' :
    readiness >= 60 ? 'text-indigo-400 border-indigo-500/30 bg-indigo-500/10' :
    'text-amber-400 border-amber-500/30 bg-amber-500/10';

  const countdowns = analytics?.exam_countdowns || [];
  const weakTopics = analytics?.weak_topics || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-indigo-950/80 via-slate-900/90 to-purple-950/80 border border-indigo-700/40 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/20">
                🚀 Flight Plan Active
              </span>
              <span className="text-xs text-slate-400">
                {user?.target_exam_name || 'Academic Semester 2026'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-100 tracking-tight">
              Welcome to <span className="bg-gradient-to-r from-indigo-300 to-purple-300 bg-clip-text text-transparent">{user?.full_name || 'AI Study Planner'}</span>! 🎯
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
              Your AI copilot has balanced today's sessions based on your exam urgency and cognitive retention intervals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onSelectTab('calendar')}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all hover:scale-105"
            >
              <Sparkles className="w-4 h-4 text-indigo-200" />
              <span>Generate AI Plan</span>
            </button>
            <button
              onClick={() => onSelectTab('pomodoro')}
              className="px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs sm:text-sm flex items-center gap-2 transition-all"
            >
              <Timer className="w-4 h-4 text-rose-400" />
              <span>Start Pomodoro</span>
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Exam Countdown Tickers */}
      {countdowns.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {countdowns.map((exam, idx) => (
            <div
              key={idx}
              className="glass-card rounded-2xl p-4 border border-slate-800 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-3 h-10 rounded-full"
                  style={{ backgroundColor: exam.color || '#6366F1' }}
                />
                <div>
                  <h3 className="text-xs font-bold text-slate-200 truncate max-w-[150px]">
                    {exam.subject_name}
                  </h3>
                  <p className="text-[10px] text-slate-400">Exam: {exam.exam_date}</p>
                </div>
              </div>
              <div className="text-right">
                <span
                  className={`text-lg font-black ${
                    exam.is_urgent ? 'text-rose-400 animate-pulse' : 'text-indigo-400'
                  }`}
                >
                  {exam.days_remaining}d
                </span>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                  Remaining
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4 Core Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Readiness Index */}
        <div className="glass-card rounded-3xl p-5 border border-slate-800/90 relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400">Readiness Score</span>
            <div className={`p-2 rounded-xl border ${readinessColor}`}>
              <Target className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-100">{readiness}%</span>
            <span className="text-xs font-semibold text-emerald-400">On Track</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-800 mt-3 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full transition-all duration-1000"
              style={{ width: `${readiness}%` }}
            />
          </div>
        </div>

        {/* Study Hours */}
        <div className="glass-card rounded-3xl p-5 border border-slate-800/90">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400">Hours Studied</span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-100">
              {analytics?.total_study_hours || 0}
            </span>
            <span className="text-xs font-medium text-slate-400">hours total</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            {analytics?.completed_sessions || 0} sessions completed
          </p>
        </div>

        {/* Current Streak */}
        <div className="glass-card rounded-3xl p-5 border border-slate-800/90">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400">Active Streak</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Flame className="w-4 h-4 fill-amber-500" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-100">
              {analytics?.streak_days || 1}
            </span>
            <span className="text-xs font-semibold text-amber-400">Days Fire 🔥</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">Keep daily momentum active!</p>
        </div>

        {/* Syllabus Completion */}
        <div className="glass-card rounded-3xl p-5 border border-slate-800/90">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400">Syllabus Covered</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-100">
              {analytics?.syllabus_completion_percentage || 0}%
            </span>
            <span className="text-xs font-semibold text-purple-300">Mastered</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-800 mt-3 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-indigo-400 rounded-full transition-all duration-1000"
              style={{ width: `${analytics?.syllabus_completion_percentage || 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* Weak Topics Diagnostic Alert */}
      {weakTopics.length > 0 && (
        <div className="glass-card rounded-3xl p-5 border border-amber-500/30 bg-amber-950/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-400 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-amber-200">
                  Target Weak Topic Detected: {weakTopics[0].topic_name}
                </h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase">
                  {weakTopics[0].status} ({weakTopics[0].accuracy}% accuracy)
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                {weakTopics[0].recommendation}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => onSelectTab('quiz')}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-1.5"
            >
              <span>Take Micro-Quiz</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2/3): Today's Schedule Agenda */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-400" />
              <h2 className="text-lg font-extrabold text-slate-100">
                Today's Flight Sessions
              </h2>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300">
                {todaySessions.length} Scheduled
              </span>
            </div>
            <button
              onClick={() => onSelectTab('calendar')}
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
            >
              <span>Full Calendar</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {todaySessions.length === 0 ? (
            <div className="glass-card rounded-3xl p-8 text-center border border-slate-800">
              <Sparkles className="w-8 h-8 text-indigo-400 mx-auto mb-2 opacity-60" />
              <p className="text-sm font-semibold text-slate-200">No sessions scheduled for today</p>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Generate an AI study plan or auto-reschedule missed sessions to populate today's schedule!
              </p>
              <button
                onClick={() => onSelectTab('calendar')}
                className="mt-4 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30"
              >
                Open Adaptive Scheduler
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {todaySessions.map((session) => (
                <div
                  key={session.id}
                  className={`glass-card rounded-2xl p-4 border transition-all ${
                    session.is_completed
                      ? 'border-emerald-500/30 bg-emerald-950/10 opacity-75'
                      : 'border-slate-800 hover:border-indigo-500/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleToggleSession(session)}
                        className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all ${
                          session.is_completed
                            ? 'bg-emerald-500 text-slate-950'
                            : 'border-2 border-slate-600 hover:border-indigo-400 text-transparent'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4 fill-current" />
                      </button>
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: session.subject_color || '#6366F1' }}
                          />
                          <span className="text-xs font-semibold text-slate-400">
                            {session.subject_name}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              session.difficulty === 'Hard'
                                ? 'bg-rose-500/10 text-rose-300 border border-rose-500/20'
                                : session.difficulty === 'Medium'
                                ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                                : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                            }`}
                          >
                            {session.difficulty}
                          </span>
                        </div>
                        <h4
                          className={`text-sm font-bold mt-1 ${
                            session.is_completed ? 'line-through text-slate-400' : 'text-slate-100'
                          }`}
                        >
                          {session.topic_name}
                        </h4>
                        <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-500" />
                            {session.start_time} ({session.duration_minutes}m)
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-indigo-300 font-medium">
                            {session.session_type}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => onStartPomodoroTask(session)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-rose-500/20 hover:text-rose-300 border border-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-all"
                      title="Launch linked Pomodoro session"
                    >
                      <Play className="w-3 h-3 text-rose-400" />
                      <span className="hidden sm:inline">Focus</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column (1/3): Quick AI Launchers & Subject Health */}
        <div className="space-y-5">
          {/* Quick AI Launchers */}
          <div className="glass-panel rounded-3xl p-5 border border-slate-800">
            <h3 className="text-sm font-extrabold text-slate-100 mb-3 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <span>AI Study Suite</span>
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => onSelectTab('quiz')}
                className="p-3 rounded-2xl bg-indigo-950/30 hover:bg-indigo-900/40 border border-indigo-800/40 text-left transition-all group"
              >
                <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  📝
                </div>
                <p className="text-xs font-bold text-slate-200">AI Quiz Arena</p>
                <p className="text-[10px] text-slate-400">Generate MCQs & test recall</p>
              </button>

              <button
                onClick={() => onSelectTab('notes')}
                className="p-3 rounded-2xl bg-purple-950/30 hover:bg-purple-900/40 border border-purple-800/40 text-left transition-all group"
              >
                <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  📑
                </div>
                <p className="text-xs font-bold text-slate-200">Notes & Cards</p>
                <p className="text-[10px] text-slate-400">Summarize & 3D flashcards</p>
              </button>

              <button
                onClick={() => onSelectTab('assistant')}
                className="p-3 rounded-2xl bg-emerald-950/30 hover:bg-emerald-900/40 border border-emerald-800/40 text-left transition-all group"
              >
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  💬
                </div>
                <p className="text-xs font-bold text-slate-200">AI Copilot</p>
                <p className="text-[10px] text-slate-400">Socratic tutoring & doubts</p>
              </button>

              <button
                onClick={() => onSelectTab('analytics')}
                className="p-3 rounded-2xl bg-sky-950/30 hover:bg-sky-900/40 border border-sky-800/40 text-left transition-all group"
              >
                <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-300 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  📊
                </div>
                <p className="text-xs font-bold text-slate-200">Readiness Radar</p>
                <p className="text-[10px] text-slate-400">Heatmaps & analytics</p>
              </button>
            </div>
          </div>

          {/* Subject Mastery Progress Bars */}
          <div className="glass-panel rounded-3xl p-5 border border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-extrabold text-slate-100 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-purple-400" />
                <span>Subject Mastery</span>
              </h3>
              <button
                onClick={() => onSelectTab('subjects')}
                className="text-[11px] text-indigo-400 hover:text-indigo-300 font-semibold"
              >
                Manage
              </button>
            </div>
            <div className="space-y-3">
              {(analytics?.subject_mastery || []).map((sub, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-300 truncate max-w-[170px]">{sub.subject_name}</span>
                    <span className="text-slate-400">{sub.mastery_percentage}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${sub.mastery_percentage}%`,
                        backgroundColor: sub.color || '#6366F1',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
