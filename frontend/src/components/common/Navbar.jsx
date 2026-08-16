import React, { useState } from 'react';
import {
  Sparkles, Flame, Zap, Settings, LogOut,
  Timer, ChevronDown, BookOpen, Star, Bell
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Navbar = ({ onOpenSettings, onOpenAuth, onSelectTab }) => {
  const { user, logout, isAuthenticated } = useAuth();
  const [showDropdown, setShowDropdown] = useState(false);

  const xpPct  = user ? (user.total_xp % 250) / 2.5 : 40;
  const level  = user?.level || 1;
  const streak = user?.streak_days || 1;
  const initials = user?.full_name
    ? user.full_name.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase()
    : 'SP';

  return (
    <header className="sticky top-0 z-40 w-full px-4 lg:px-8 py-3 border-b border-white/[0.06]"
      style={{ background: 'rgba(6,9,18,0.85)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)' }}>
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">

        {/* ── Brand ── */}
        <button
          onClick={() => onSelectTab('dashboard')}
          className="flex items-center gap-3 group flex-shrink-0"
        >
          <div className="relative">
            <div className="w-9 h-9 rounded-xl grad-hero flex items-center justify-center shadow-lg glow-primary
                           group-hover:scale-110 transition-transform duration-200">
              <BookOpen className="w-4.5 h-4.5 text-white" />
            </div>
            {/* pulse ring */}
            <div className="absolute inset-0 rounded-xl grad-hero opacity-30 animate-ping" style={{ animationDuration: '3s' }} />
          </div>
          <div className="hidden sm:block">
            <p className="text-base font-extrabold leading-tight text-grad-white tracking-tight">
              AI Study <span className="text-indigo-400">Planner</span>
            </p>
            <p className="text-[10px] text-slate-500 leading-none font-medium">Adaptive · AI-Powered</p>
          </div>
        </button>

        {/* ── Center stats (authenticated) ── */}
        {isAuthenticated && user && (
          <div className="hidden md:flex items-center gap-2">
            {/* Streak */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold
                           bg-amber-500/08 border-amber-500/20 text-amber-300">
              <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              {streak}d
            </div>

            {/* Level + XP bar */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border
                           bg-purple-500/08 border-purple-500/20 text-purple-300">
              <Star className="w-3.5 h-3.5 text-purple-400 fill-purple-400" />
              <span className="text-xs font-bold">Lvl {level}</span>
              <div className="w-16 h-1.5 rounded-full bg-purple-950/80 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-purple-400 to-indigo-400 transition-all duration-700"
                  style={{ width: `${xpPct}%` }} />
              </div>
              <span className="text-[10px] text-slate-400">{user.total_xp || 0} XP</span>
            </div>

            {/* Focus Sprint */}
            <button
              onClick={() => onSelectTab('pomodoro')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold
                         bg-rose-500/08 border-rose-500/20 text-rose-300 hover:bg-rose-500/15 transition-colors"
            >
              <Timer className="w-3.5 h-3.5 text-rose-400" />
              Focus
            </button>
          </div>
        )}

        {/* ── Right actions ── */}
        <div className="flex items-center gap-2">
          {/* Settings */}
          <button
            onClick={onOpenSettings}
            className="p-2.5 rounded-xl border border-white/06 text-slate-400 hover:text-white
                       hover:bg-white/05 hover:border-white/12 transition-all hover:scale-105"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* User avatar / dropdown OR Sign In */}
          {isAuthenticated && user ? (
            <div className="relative">
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-xl border border-indigo-500/25
                           bg-indigo-950/50 hover:bg-indigo-900/60 text-slate-200 text-xs font-semibold transition-all"
              >
                {/* Avatar */}
                <div className="w-7 h-7 rounded-lg grad-hero flex items-center justify-center text-white font-black text-xs">
                  {initials}
                </div>
                <span className="hidden lg:inline max-w-[110px] truncate">{user.full_name}</span>
                <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
              </button>

              {showDropdown && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowDropdown(false)} />
                  <div className="absolute right-0 mt-2 w-60 rounded-2xl shadow-2xl p-2 z-50 animate-in
                                  border border-white/08"
                    style={{ background: 'rgba(12,16,28,0.97)', backdropFilter: 'blur(24px)' }}>
                    {/* User info */}
                    <div className="px-3 py-3 border-b border-white/06 mb-1">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-9 h-9 rounded-xl grad-hero flex items-center justify-center text-white font-black text-sm">
                          {initials}
                        </div>
                        <div>
                          <p className="font-bold text-sm text-slate-100 truncate">{user.full_name}</p>
                          <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                        </div>
                      </div>
                      {/* Mini XP bar */}
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-purple-400 font-bold">Lvl {level}</span>
                        <div className="flex-1 h-1 rounded-full bg-slate-800 overflow-hidden">
                          <div className="h-full rounded-full bg-gradient-to-r from-purple-500 to-indigo-500"
                            style={{ width: `${xpPct}%` }} />
                        </div>
                        <span className="text-[10px] text-slate-500">{user.total_xp || 0} XP</span>
                      </div>
                    </div>

                    <button
                      onClick={() => { setShowDropdown(false); onOpenSettings(); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs text-slate-300 hover:text-white hover:bg-white/05 transition-all"
                    >
                      <Settings className="w-4 h-4 text-indigo-400" />
                      Study Settings & API Key
                    </button>
                    <button
                      onClick={() => { setShowDropdown(false); logout(); }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs text-rose-400 hover:bg-rose-950/40 transition-all mt-0.5"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="px-5 py-2.5 rounded-xl grad-hero text-white text-xs font-bold shadow-lg glow-btn hover:scale-105 transition-all"
            >
              Sign In / Demo
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
