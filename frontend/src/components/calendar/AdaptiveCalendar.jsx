import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  RotateCcw,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus,
  Play,
  Filter,
  Check
} from 'lucide-react';
import { scheduleService, subjectService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export const AdaptiveCalendar = ({ onStartPomodoroTask }) => {
  const { user, fireConfetti, showToast } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentWeekStart, setCurrentWeekStart] = useState(() => {
    const d = new Date();
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
    return new Date(d.setDate(diff));
  });
  const [viewMode, setViewMode] = useState('week'); // 'week' or 'day'
  const [selectedDay, setSelectedDay] = useState(new Date().toISOString().split('T')[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);

  const fetchSchedule = async () => {
    try {
      setLoading(true);
      const res = await scheduleService.getSchedule();
      setSessions(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedule();
  }, []);

  const handleGeneratePlan = async () => {
    try {
      setIsGenerating(true);
      const todayStr = new Date().toISOString().split('T')[0];
      const res = await scheduleService.generatePlan({
        start_date: todayStr,
        include_revisions: true,
        include_quizzes: true,
        daily_max_hours: user?.daily_target_hours || 4.0,
      });
      setSessions(res.data);
      setShowGenerateModal(false);
      fireConfetti();
      showToast('AI Study Plan generated with Spaced Repetition & Buffers! 🚀');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to generate plan', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAutoReschedule = async () => {
    try {
      setIsRescheduling(true);
      const res = await scheduleService.reschedule();
      setSessions(res.data);
      fireConfetti();
      showToast('⚡ Missed sessions intelligently redistributed into future buffer slots!');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Rescheduling error', 'error');
    } finally {
      setIsRescheduling(false);
    }
  };

  const handleToggleComplete = async (session) => {
    const newStatus = !session.is_completed;
    try {
      await scheduleService.updateSession(session.id, { is_completed: newStatus });
      setSessions((prev) =>
        prev.map((s) => (s.id === session.id ? { ...s, is_completed: newStatus } : s))
      );
      if (newStatus) {
        fireConfetti();
        showToast(`Completed "${session.topic_name}"! +40 XP ⭐`);
      }
    } catch (err) {
      showToast('Failed to update session', 'error');
    }
  };

  // Generate 7 days of the week starting from currentWeekStart
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(currentWeekStart);
    d.setDate(d.getDate() + i);
    return {
      dateObj: d,
      dateStr: d.toISOString().split('T')[0],
      dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNumber: d.getDate(),
      isToday: d.toISOString().split('T')[0] === new Date().toISOString().split('T')[0],
    };
  });

  const nextWeek = () => {
    const d = new Date(currentWeekStart);
    d.setDate(d.getDate() + 7);
    setCurrentWeekStart(d);
  };

  const prevWeek = () => {
    const d = new Date(currentWeekStart);
    d.setDate(d.getDate() - 7);
    setCurrentWeekStart(d);
  };

  const jumpToToday = () => {
    const d = new Date();
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    setCurrentWeekStart(new Date(d.setDate(diff)));
    setSelectedDay(new Date().toISOString().split('T')[0]);
  };

  // Missed sessions count
  const todayStr = new Date().toISOString().split('T')[0];
  const missedCount = sessions.filter(
    (s) => s.date < todayStr && !s.is_completed
  ).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header & Adaptive Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-panel rounded-3xl p-5 border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-indigo-400" />
              <span>Adaptive Study Calendar</span>
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase">
              Dynamic Balancing
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Day-by-day timetable tailored to topic difficulty, spaced revision, and available study hours.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {missedCount > 0 && (
            <button
              onClick={handleAutoReschedule}
              disabled={isRescheduling}
              className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-2 transition-all hover:scale-105 shadow-lg shadow-amber-500/10"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isRescheduling ? 'animate-spin' : ''}`} />
              <span>Auto-Reschedule ({missedCount} Missed)</span>
            </button>
          )}

          <button
            onClick={() => setShowGenerateModal(true)}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all hover:scale-105"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
            <span>Generate AI Plan</span>
          </button>
        </div>
      </div>

      {/* Date Navigation & View Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Week navigation buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={prevWeek}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={jumpToToday}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white text-xs font-semibold"
          >
            Today
          </button>
          <button
            onClick={nextWeek}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="text-xs sm:text-sm font-bold text-slate-200 ml-2">
            {weekDays[0].dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} –{' '}
            {weekDays[6].dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
        </div>

        {/* View Switcher */}
        <div className="flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800 self-start sm:self-auto">
          <button
            onClick={() => setViewMode('week')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'week'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Weekly Grid
          </button>
          <button
            onClick={() => setViewMode('day')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              viewMode === 'day'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Daily Agenda
          </button>
        </div>
      </div>

      {/* Week Day Header Selector */}
      <div className="grid grid-cols-7 gap-2">
        {weekDays.map((day) => {
          const isSelected = selectedDay === day.dateStr;
          const daySessionsCount = sessions.filter((s) => s.date === day.dateStr).length;
          return (
            <button
              key={day.dateStr}
              onClick={() => setSelectedDay(day.dateStr)}
              className={`p-3 rounded-2xl border text-center transition-all ${
                isSelected
                  ? 'bg-indigo-600/30 border-indigo-500 shadow-lg shadow-indigo-500/20'
                  : day.isToday
                  ? 'bg-slate-900 border-indigo-500/50'
                  : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <span className="block text-[11px] font-semibold text-slate-400 uppercase">
                {day.dayName}
              </span>
              <span
                className={`inline-block w-7 h-7 rounded-full text-xs font-bold leading-7 mt-1 ${
                  day.isToday ? 'bg-indigo-600 text-white' : 'text-slate-200'
                }`}
              >
                {day.dayNumber}
              </span>
              {daySessionsCount > 0 && (
                <div className="flex items-center justify-center gap-1 mt-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                  <span className="text-[10px] text-slate-400 font-medium">{daySessionsCount}</span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Weekly Grid View */}
      {viewMode === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((day) => {
            const daySessions = sessions.filter((s) => s.date === day.dateStr);
            return (
              <div
                key={day.dateStr}
                className={`glass-panel rounded-3xl p-3.5 border flex flex-col min-h-[320px] ${
                  day.isToday ? 'border-indigo-500/40 bg-indigo-950/10' : 'border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
                  <span className="text-xs font-bold text-slate-200">
                    {day.dayName} {day.dayNumber}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {daySessions.length} tasks
                  </span>
                </div>

                <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[480px]">
                  {daySessions.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-center p-4">
                      <p className="text-[11px] text-slate-400">Buffer / Rest Slot</p>
                    </div>
                  ) : (
                    daySessions.map((s) => (
                      <div
                        key={s.id}
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          s.is_completed
                            ? 'bg-emerald-950/20 border-emerald-500/30 opacity-70'
                            : s.is_missed
                            ? 'bg-rose-950/20 border-rose-500/40'
                            : 'bg-slate-900/90 border-slate-800 hover:border-indigo-500/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1 mb-1">
                          <span
                            className="text-[9px] font-bold px-1.5 py-0.5 rounded text-white truncate max-w-[100px]"
                            style={{ backgroundColor: s.subject_color || '#6366F1' }}
                          >
                            {s.subject_name}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {s.start_time}
                          </span>
                        </div>

                        <p
                          className={`text-xs font-bold leading-tight ${
                            s.is_completed ? 'line-through text-slate-400' : 'text-slate-100'
                          }`}
                        >
                          {s.topic_name}
                        </p>

                        <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-slate-800/80">
                          <span className="text-[10px] text-slate-400">{s.duration_minutes}m</span>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => onStartPomodoroTask(s)}
                              className="p-1 rounded bg-slate-800 hover:bg-rose-500/20 text-rose-400"
                              title="Start Focus"
                            >
                              <Play className="w-2.5 h-2.5" />
                            </button>
                            <button
                              onClick={() => handleToggleComplete(s)}
                              className={`p-1 rounded ${
                                s.is_completed
                                  ? 'bg-emerald-500 text-slate-950'
                                  : 'bg-slate-800 text-slate-400 hover:text-white'
                              }`}
                            >
                              <Check className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Daily Agenda View */}
      {viewMode === 'day' && (
        <div className="glass-panel rounded-3xl p-6 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-base font-extrabold text-slate-100">
                Detailed Agenda for {selectedDay}
              </h3>
              <p className="text-xs text-slate-400">
                Focus on high-yield active recall and complete tasks in sequential timeblocks.
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-xl bg-indigo-500/20 text-indigo-300">
              {sessions.filter((s) => s.date === selectedDay).length} Scheduled Sessions
            </span>
          </div>

          <div className="space-y-3">
            {sessions.filter((s) => s.date === selectedDay).length === 0 ? (
              <div className="text-center py-12">
                <Sparkles className="w-8 h-8 text-indigo-400 mx-auto mb-2 opacity-50" />
                <p className="text-sm font-semibold text-slate-300">No sessions on this day</p>
                <p className="text-xs text-slate-400 mt-1">Enjoy your cognitive recovery time!</p>
              </div>
            ) : (
              sessions
                .filter((s) => s.date === selectedDay)
                .map((session) => (
                  <div
                    key={session.id}
                    className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${
                      session.is_completed
                        ? 'bg-emerald-950/15 border-emerald-500/30'
                        : 'bg-slate-900/80 border-slate-800 hover:border-indigo-500/40'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => handleToggleComplete(session)}
                        className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all ${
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
                          <span className="text-xs font-bold text-slate-300">
                            {session.subject_name}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-indigo-300 font-semibold">
                            {session.session_type}
                          </span>
                        </div>
                        <h4
                          className={`text-sm font-bold mt-1 ${
                            session.is_completed ? 'line-through text-slate-400' : 'text-slate-100'
                          }`}
                        >
                          {session.topic_name}
                        </h4>
                        {session.notes && (
                          <p className="text-xs text-slate-400 mt-0.5">{session.notes}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right hidden sm:block">
                        <p className="text-xs font-bold text-slate-200">{session.start_time}</p>
                        <p className="text-[10px] text-slate-400">{session.duration_minutes} mins</p>
                      </div>
                      <button
                        onClick={() => onStartPomodoroTask(session)}
                        className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 text-xs font-bold flex items-center gap-1.5 transition-all"
                      >
                        <Play className="w-3.5 h-3.5 text-rose-400" />
                        <span>Focus</span>
                      </button>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* Generate AI Plan Modal */}
      {showGenerateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md glass-panel rounded-3xl p-6 border border-slate-700 shadow-2xl relative">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">AI Plan Generator</h3>
                <p className="text-xs text-slate-400">Generate realistic, adaptive study schedule</p>
              </div>
            </div>

            <div className="space-y-4 text-xs text-slate-300">
              <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                <p className="font-semibold text-slate-200">✨ What the AI Plan Includes:</p>
                <ul className="space-y-1.5 text-slate-400">
                  <li>• Prioritizes difficult topics & earlier exam dates</li>
                  <li>• Spaced Repetition reviews on +1d, +3d, +7d</li>
                  <li>• Interleaved subject rotation to prevent burnout</li>
                  <li>• Caps daily hours to your target ({user?.daily_target_hours || 4}h/day)</li>
                </ul>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGenerateModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleGeneratePlan}
                  disabled={isGenerating}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 flex items-center gap-2"
                >
                  {isGenerating ? (
                    <span>Generating Schedule...</span>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Generate Now</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
