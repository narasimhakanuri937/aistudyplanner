import React, { useState, useEffect } from 'react';
import { Navbar } from './components/common/Navbar';
import { Sidebar } from './components/common/Sidebar';
import { DashboardOverview } from './components/dashboard/DashboardOverview';
import { AdaptiveCalendar } from './components/calendar/AdaptiveCalendar';
import { SubjectsManager } from './components/subjects/SubjectsManager';
import { QuizArena } from './components/quiz/QuizArena';
import { NotesStudio } from './components/notes/NotesStudio';
import { StudyAssistant } from './components/assistant/StudyAssistant';
import { PomodoroView } from './components/pomodoro/PomodoroView';
import { AnalyticsDashboard } from './components/analytics/AnalyticsDashboard';
import { SettingsModal } from './components/settings/SettingsModal';
import { AuthModal } from './components/auth/AuthModal';
import { QuickSetupWizard } from './components/onboarding/QuickSetupWizard';
import { useAuth } from './context/AuthContext';
import { subjectService } from './services/api';

export function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [selectedPomodoroTask, setSelectedPomodoroTask] = useState(null);
  const [hasSubjects, setHasSubjects] = useState(null); // null = loading
  const [showWizard, setShowWizard] = useState(false);
  const { isAuthenticated, token } = useAuth();

  /* Check if user already has subjects → skip wizard */
  useEffect(() => {
    const check = async () => {
      if (!token) { setHasSubjects(false); return; }
      try {
        const res = await subjectService.list();
        const count = res.data?.length || 0;
        setHasSubjects(count > 0);
        setShowWizard(count === 0);
      } catch {
        setHasSubjects(false);
        setShowWizard(true);
      }
    };
    check();
  }, [token]);

  const handleStartPomodoroTask = (task) => {
    setSelectedPomodoroTask(task);
    setActiveTab('pomodoro');
  };

  const handleWizardComplete = () => {
    setShowWizard(false);
    setHasSubjects(true);
    setActiveTab('dashboard');
  };

  /* ── Loading skeleton ── */
  if (hasSubjects === null) return (
    <div className="mesh-bg" />
  );

  /* ── Full-screen wizard for first-time users ── */
  if (showWizard) return (
    <div className="min-h-screen bg-[#060912] text-slate-100 flex flex-col font-sans">
      <div className="mesh-bg" />
      <div className="mesh-orb w-[500px] h-[500px] bg-indigo-600/10 top-[-150px] right-[-100px] fixed" />
      <div className="mesh-orb w-[400px] h-[400px] bg-purple-600/08 bottom-[-100px] left-[-80px] fixed" style={{ animationDelay: '4s' }} />

      {/* Minimal nav during wizard */}
      <header className="relative z-50 h-16 flex items-center justify-between px-6 border-b border-white/5 backdrop-blur-xl bg-[#060912]/80">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl grad-hero flex items-center justify-center shadow-lg glow-primary">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
              <path d="M6 12v5c3 3 9 3 12 0v-5"/>
            </svg>
          </div>
          <span className="font-extrabold text-lg tracking-tight text-grad-white">
            AI Study <span className="text-indigo-400">Planner</span>
          </span>
        </div>
        <button
          onClick={() => setIsAuthOpen(true)}
          className="text-xs font-semibold text-slate-400 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5"
        >
          Sign In
        </button>
      </header>

      <main className="relative z-10 flex-1 overflow-y-auto">
        <QuickSetupWizard onComplete={handleWizardComplete} />
      </main>

      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
    </div>
  );

  /* ── Main App Shell ── */
  return (
    <div className="min-h-screen bg-[#060912] text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* Ambient background */}
      <div className="mesh-bg" />
      <div className="mesh-orb w-[600px] h-[600px] bg-indigo-600/08 top-[-200px] right-[-150px] fixed pointer-events-none" />
      <div className="mesh-orb w-[400px] h-[400px] bg-purple-600/06 bottom-[-100px] left-[-80px] fixed pointer-events-none" style={{ animationDelay: '5s' }} />

      {/* Navbar */}
      <div className="relative z-50">
        <Navbar
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenAuth={() => setIsAuthOpen(true)}
          onSelectTab={setActiveTab}
        />
      </div>

      {/* Body */}
      <div className="relative z-10 flex-1 flex flex-col md:flex-row max-w-7xl w-full mx-auto">
        <Sidebar activeTab={activeTab} onSelectTab={setActiveTab} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto min-h-0">

          {activeTab === 'dashboard' && (
            <DashboardOverview
              onSelectTab={setActiveTab}
              onStartPomodoroTask={handleStartPomodoroTask}
            />
          )}

          {activeTab === 'calendar' && (
            <AdaptiveCalendar onStartPomodoroTask={handleStartPomodoroTask} />
          )}

          {activeTab === 'subjects' && <SubjectsManager />}
          {activeTab === 'quiz'     && <QuizArena />}
          {activeTab === 'notes'    && <NotesStudio />}
          {activeTab === 'assistant' && <StudyAssistant />}

          {activeTab === 'pomodoro' && (
            <PomodoroView initialSession={selectedPomodoroTask} />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsDashboard onSelectTab={setActiveTab} />
          )}
        </main>
      </div>

      {/* Modals */}
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
      <AuthModal    isOpen={isAuthOpen}    onClose={() => setIsAuthOpen(false)} />
    </div>
  );
}

export default App;
