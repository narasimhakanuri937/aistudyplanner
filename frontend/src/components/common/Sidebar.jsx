import React from 'react';
import {
  LayoutDashboard, CalendarDays, BookMarked,
  BrainCircuit, FileText, MessageSquareCode,
  Timer, BarChart3, Sparkles,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard',       icon: LayoutDashboard, badge: null,        color: '#6366F1' },
  { id: 'subjects',  label: 'Subjects & Topics',icon: BookMarked,      badge: null,        color: '#8B5CF6' },
  { id: 'calendar',  label: 'Study Calendar',   icon: CalendarDays,    badge: 'AI',        color: '#3B82F6' },
  { id: 'quiz',      label: 'AI Quiz Arena',    icon: BrainCircuit,    badge: 'AI',        color: '#EC4899' },
  { id: 'notes',     label: 'Notes & Flashcards',icon: FileText,       badge: 'AI',        color: '#10B981' },
  { id: 'assistant', label: 'AI Study Copilot', icon: MessageSquareCode,badge: 'Claude',   color: '#F59E0B' },
  { id: 'pomodoro',  label: 'Focus Pomodoro',   icon: Timer,           badge: 'Sound',     color: '#EF4444' },
  { id: 'analytics', label: 'Analytics',        icon: BarChart3,       badge: null,        color: '#06B6D4' },
];

export const Sidebar = ({ activeTab, onSelectTab }) => (
  <aside className="w-full md:w-60 flex-shrink-0 flex flex-col border-r border-white/[0.05] md:min-h-[calc(100vh-56px)]"
    style={{ background: 'rgba(8,11,20,0.60)', backdropFilter: 'blur(20px)' }}>

    {/* Horizontal scroll on mobile */}
    <nav className="flex md:flex-col gap-1 p-3 overflow-x-auto md:overflow-x-visible">
      <p className="hidden md:block px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-widest text-slate-600">
        Navigation
      </p>

      {NAV_ITEMS.map(({ id, label, icon: Icon, badge, color }) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            onClick={() => onSelectTab(id)}
            className={`nav-item flex-shrink-0 md:flex-shrink group ${active ? 'active' : ''}`}
          >
            {/* Active indicator bar */}
            {active && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full hidden md:block"
                style={{ backgroundColor: color }} />
            )}

            <span className={`flex-shrink-0 p-1.5 rounded-xl transition-all duration-200 ${active ? 'shadow-sm' : 'group-hover:bg-white/05'}`}
              style={active ? { backgroundColor: `${color}25`, boxShadow: `0 2px 8px ${color}30` } : {}}>
              <Icon className="w-4 h-4" style={{ color: active ? color : undefined }} />
            </span>

            <span className="hidden md:inline flex-1 text-left text-xs leading-tight">{label}</span>

            {badge && (
              <span className={`hidden md:inline text-[9px] font-black px-1.5 py-0.5 rounded-md transition-all ${
                active ? 'bg-white/15 text-white' : 'bg-white/05 text-slate-500 group-hover:text-slate-400'
              }`}>
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>

    {/* Bottom status card */}
    <div className="hidden md:block mt-auto m-3 p-3.5 rounded-2xl border border-indigo-500/15"
      style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(139,92,246,0.05))' }}>
      <div className="flex items-center gap-2 mb-1.5">
        <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-[11px] font-bold text-indigo-300">AI Core Active</span>
        <Sparkles className="w-3 h-3 text-purple-400 ml-auto" />
      </div>
      <p className="text-[10px] text-slate-500 leading-relaxed">
        Spaced repetition &amp; auto-rescheduling running in background
      </p>
    </div>
  </aside>
);
