import React, { useState } from 'react';
import {
  X,
  Settings,
  Key,
  Clock,
  Calendar,
  Sparkles,
  Save,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const SettingsModal = ({ isOpen, onClose }) => {
  const { user, updateProfile } = useAuth();
  const [formData, setFormData] = useState({
    full_name: user?.full_name || '',
    target_exam_name: user?.target_exam_name || '',
    daily_target_hours: user?.daily_target_hours || 4.0,
    weekend_target_hours: user?.weekend_target_hours || 6.0,
    preferred_study_time: user?.preferred_study_time || 'morning',
    pomodoro_work_minutes: user?.pomodoro_work_minutes || 25,
    pomodoro_break_minutes: user?.pomodoro_break_minutes || 5,
    anthropic_api_key: user?.anthropic_api_key || '',
  });
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateProfile(formData);
    setSaving(false);
    if (res.success) {
      setSavedSuccess(true);
      setTimeout(() => {
        setSavedSuccess(false);
        onClose();
      }, 1000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-xl glass-panel rounded-3xl p-6 sm:p-8 border border-slate-700/80 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-all"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-100">Study Preferences & AI Configuration</h2>
            <p className="text-xs text-slate-400">Tune your adaptive scheduler and AI features</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* User & Exam Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-100 text-sm focus:outline-none focus:border-indigo-500 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Target Exam / Semester Goal
              </label>
              <input
                type="text"
                value={formData.target_exam_name}
                onChange={(e) => setFormData({ ...formData, target_exam_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-100 text-sm focus:outline-none focus:border-indigo-500 transition-all"
                placeholder="e.g. Computer Science Finals 2026"
              />
            </div>
          </div>

          {/* Daily Study Hours & Weekend Hours */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-900/50 border border-slate-800">
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-indigo-400" /> Weekday Study Target
                </label>
                <span className="text-xs font-bold text-indigo-400">{formData.daily_target_hours} hrs/day</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                step="0.5"
                value={formData.daily_target_hours}
                onChange={(e) => setFormData({ ...formData, daily_target_hours: parseFloat(e.target.value) })}
                className="w-full accent-indigo-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-purple-400" /> Weekend Study Target
                </label>
                <span className="text-xs font-bold text-purple-400">{formData.weekend_target_hours} hrs/day</span>
              </div>
              <input
                type="range"
                min="1"
                max="14"
                step="0.5"
                value={formData.weekend_target_hours}
                onChange={(e) => setFormData({ ...formData, weekend_target_hours: parseFloat(e.target.value) })}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Preferred Study Time */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              Peak Focus Study Window
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'morning', label: '🌅 Morning', time: '08:00 AM' },
                { id: 'afternoon', label: '☀️ Afternoon', time: '01:00 PM' },
                { id: 'evening', label: '🌆 Evening', time: '05:00 PM' },
                { id: 'night', label: '🌙 Night Owl', time: '08:30 PM' },
              ].map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setFormData({ ...formData, preferred_study_time: opt.id })}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    formData.preferred_study_time === opt.id
                      ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200 font-semibold shadow-lg shadow-indigo-500/10'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <p className="text-xs font-medium">{opt.label}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{opt.time}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Anthropic Claude API Key (Optional Override) */}
          <div className="p-4 rounded-2xl bg-indigo-950/20 border border-indigo-800/30">
            <div className="flex items-center gap-2 mb-2">
              <Key className="w-4 h-4 text-indigo-400" />
              <label className="text-xs font-bold text-indigo-200">
                Anthropic Claude API Key (Optional)
              </label>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                Built-in AI Active
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mb-2.5">
              StudyPilot features a built-in intelligent heuristic engine. Add your Anthropic API Key below to unlock direct live Claude 3.5 Sonnet queries!
            </p>
            <input
              type="password"
              value={formData.anthropic_api_key}
              onChange={(e) => setFormData({ ...formData, anthropic_api_key: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 text-slate-100 text-sm focus:outline-none focus:border-indigo-500 font-mono"
              placeholder="sk-ant-api03-..."
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all hover:scale-105"
            >
              {savedSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Saved!</span>
                </>
              ) : saving ? (
                <span>Updating...</span>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Preferences</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
