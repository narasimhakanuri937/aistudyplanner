import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Target,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis
} from 'recharts';
import { analyticsService } from '../../services/api';

export const AnalyticsDashboard = ({ onSelectTab }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsService.getOverview().then((res) => {
      setData(res.data);
      setLoading(false);
    });
  }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    );
  }

  const readiness = data.readiness_score || 75;
  const weakTopics = data.weak_topics || [];
  const velocityData = data.study_velocity || [];
  const subjectMastery = data.subject_mastery || [];
  const heatmapData = data.heatmap_data || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-5 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-400" />
              <span>Deep Study Analytics & Weak Topics Radar</span>
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 uppercase">
              Predictive Model
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Comprehensive diagnostic insights into exam readiness index, study velocity, and knowledge retention.
          </p>
        </div>
      </div>

      {/* Top 3 Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Readiness Score Breakdown */}
        <div className="glass-card rounded-3xl p-6 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">Readiness Score</span>
            <span className="text-xs font-extrabold text-indigo-400">Target: 90%+</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-slate-100">{readiness}%</span>
            <span className="text-xs font-semibold text-emerald-400">High Probability Pass</span>
          </div>
          <div className="space-y-1.5 pt-2 text-xs text-slate-400">
            <div className="flex justify-between">
              <span>Syllabus Coverage (40%)</span>
              <span className="font-semibold text-slate-200">{data.syllabus_completion_percentage}%</span>
            </div>
            <div className="flex justify-between">
              <span>Schedule Adherence (30%)</span>
              <span className="font-semibold text-slate-200">
                {data.total_sessions > 0
                  ? Math.round((data.completed_sessions / data.total_sessions) * 100)
                  : 50}
                %
              </span>
            </div>
          </div>
        </div>

        {/* Study Velocity */}
        <div className="glass-card rounded-3xl p-6 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">Study Velocity</span>
            <span className="text-xs font-extrabold text-emerald-400">Past 7 Days</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-slate-100">{data.total_study_hours}</span>
            <span className="text-xs font-semibold text-slate-400">Total Hours</span>
          </div>
          <p className="text-xs text-slate-400 pt-2">
            Average study consistency is exceeding recommended baseline for your upcoming exams.
          </p>
        </div>

        {/* Level & Mastery XP */}
        <div className="glass-card rounded-3xl p-6 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">Student Rank</span>
            <span className="text-xs font-extrabold text-purple-400">Level {data.level || 1}</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-slate-100">{data.current_xp || 100}</span>
            <span className="text-xs font-semibold text-purple-300">Total XP Earned</span>
          </div>
          <p className="text-xs text-slate-400 pt-2">
            🔥 {data.streak_days || 1} days uninterrupted study streak active!
          </p>
        </div>
      </div>

      {/* Weak Topics Radar Table */}
      <div className="glass-panel rounded-3xl p-6 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-100 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <span>Target Weak Topics Diagnostic Matrix</span>
          </h3>
          <button
            onClick={() => onSelectTab('quiz')}
            className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
          >
            <span>Launch Targeted Quiz</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {weakTopics.length === 0 ? (
          <div className="p-6 text-center rounded-2xl bg-emerald-950/20 border border-emerald-500/30">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <p className="text-sm font-bold text-emerald-200">No Critical Weak Areas Detected!</p>
            <p className="text-xs text-slate-400 mt-1">All quiz submissions and topic confidence scores are above 70% threshold.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {weakTopics.map((wt, i) => (
              <div
                key={i}
                className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-slate-100">{wt.topic_name}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                      {wt.subject_name}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        wt.status === 'Critical'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {wt.status} ({wt.accuracy}% acc)
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{wt.recommendation}</p>
                </div>

                <button
                  onClick={() => onSelectTab('quiz')}
                  className="px-4 py-2 rounded-xl bg-indigo-600/30 hover:bg-indigo-600 text-indigo-200 hover:text-white border border-indigo-500/40 text-xs font-bold transition-all shrink-0 self-start md:self-auto"
                >
                  Practice Recall
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2 Recharts Graphs: Study Velocity & Subject Mastery */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Graph 1: 7-Day Study Velocity */}
        <div className="glass-panel rounded-3xl p-6 border border-slate-800 space-y-4">
          <h3 className="text-sm font-extrabold text-slate-100 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span>Study Velocity: Actual vs Daily Target Hours</span>
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={velocityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="velocityGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111827',
                    borderColor: '#374151',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="actual_hours"
                  name="Actual Hours"
                  stroke="#6366F1"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#velocityGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="target_hours"
                  name="Target Goal"
                  stroke="#10B981"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                  fill="none"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Graph 2: Subject Mastery Radar / Bar */}
        <div className="glass-panel rounded-3xl p-6 border border-slate-800 space-y-4">
          <h3 className="text-sm font-extrabold text-slate-100 flex items-center gap-2">
            <Target className="w-4 h-4 text-purple-400" />
            <span>Subject Mastery vs Target Goal</span>
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectMastery} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="subject_name" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111827',
                    borderColor: '#374151',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="mastery_percentage" name="Covered %" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="target_score" name="Target %" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 30-Day Activity Heatmap */}
      <div className="glass-panel rounded-3xl p-6 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-100 flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-400" />
            <span>30-Day Study Consistency Heatmap</span>
          </h3>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-semibold">
            <span>Less</span>
            <span className="w-3 h-3 rounded bg-slate-800" />
            <span className="w-3 h-3 rounded bg-indigo-950" />
            <span className="w-3 h-3 rounded bg-indigo-700" />
            <span className="w-3 h-3 rounded bg-indigo-500" />
            <span>More</span>
          </div>
        </div>

        <div className="grid grid-cols-10 sm:grid-cols-15 md:grid-cols-30 gap-1.5 overflow-x-auto pt-2">
          {heatmapData.map((cell, idx) => {
            const bgClass =
              cell.intensity === 0
                ? 'bg-slate-800/80'
                : cell.intensity === 1
                ? 'bg-indigo-950 border border-indigo-800'
                : cell.intensity === 2
                ? 'bg-indigo-700'
                : 'bg-indigo-500 glow-primary';

            return (
              <div
                key={idx}
                className={`w-full h-8 rounded-lg ${bgClass} transition-all hover:scale-110 cursor-pointer`}
                title={`${cell.date}: ${cell.count} study sessions completed`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
