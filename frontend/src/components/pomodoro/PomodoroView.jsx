import React, { useState, useEffect, useRef } from 'react';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Sparkles,
  BookOpen,
  CheckCircle2,
  Zap,
  Coffee,
  Waves
} from 'lucide-react';
import { analyticsService, subjectService } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export const PomodoroView = ({ initialSession }) => {
  const { fireConfetti, showToast, refreshUser } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState(initialSession?.subject_id || '');
  const [selectedTopicName, setSelectedTopicName] = useState(initialSession?.topic_name || '');

  // Timer Modes: 'work' (25m), 'shortBreak' (5m), 'longBreak' (15m)
  const [timerMode, setTimerMode] = useState('work');
  const modeDurations = {
    work: 25 * 60,
    shortBreak: 5 * 60,
    longBreak: 15 * 60,
  };

  const [timeLeft, setTimeLeft] = useState(modeDurations.work);
  const [isRunning, setIsRunning] = useState(false);
  const [completedCycles, setCompletedCycles] = useState(0);

  // Web Audio Ambient Generator
  const [activeSound, setActiveSound] = useState(null); // 'rain' | 'whitenoise' | 'binaural'
  const audioCtxRef = useRef(null);
  const soundNodesRef = useRef([]);

  useEffect(() => {
    subjectService.list().then((res) => {
      setSubjects(res.data);
      if (res.data.length > 0 && !selectedSubjectId) {
        setSelectedSubjectId(res.data[0].id);
        setSelectedTopicName(res.data[0].topics[0]?.name || res.data[0].name);
      }
    });
  }, []);

  // Update timer when mode changes
  useEffect(() => {
    setTimeLeft(modeDurations[timerMode]);
    setIsRunning(false);
  }, [timerMode]);

  // Countdown Interval
  useEffect(() => {
    let interval = null;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isRunning) {
      setIsRunning(false);
      handleTimerComplete();
    }
    return () => clearInterval(interval);
  }, [isRunning, timeLeft]);

  const handleTimerComplete = async () => {
    fireConfetti();
    if (timerMode === 'work') {
      setCompletedCycles((prev) => prev + 1);
      showToast('🎉 25-minute Focus Sprint Completed! +30 XP logged!');
      try {
        await analyticsService.logPomodoro({
          duration_minutes: 25,
          subject_id: selectedSubjectId,
          topic_id: selectedTopicName,
          notes: `Focus block on ${selectedTopicName}`,
        });
        refreshUser();
      } catch (err) {
        console.error(err);
      }
      setTimerMode('shortBreak');
    } else {
      showToast('Break time is over! Ready for the next focus sprint? 🚀');
      setTimerMode('work');
    }
  };

  // Web Audio Synthesis for Ambient Sounds
  const stopAmbientSound = () => {
    soundNodesRef.current.forEach((node) => {
      try {
        node.stop();
        node.disconnect();
      } catch (e) {}
    });
    soundNodesRef.current = [];
    setActiveSound(null);
  };

  const playAmbientSound = (type) => {
    if (activeSound === type) {
      stopAmbientSound();
      return;
    }
    stopAmbientSound();

    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      if (type === 'rain' || type === 'whitenoise') {
        // Noise buffer generator
        const bufferSize = 2 * ctx.sampleRate;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }

        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = type === 'rain' ? 'lowpass' : 'bandpass';
        filter.frequency.setValueAtTime(type === 'rain' ? 800 : 1200, ctx.currentTime);

        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(0.08, ctx.currentTime);

        whiteNoise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);

        whiteNoise.start();
        soundNodesRef.current = [whiteNoise, filter, gainNode];
        setActiveSound(type);
      } else if (type === 'binaural') {
        // 40Hz Gamma / Alpha focus tone generator
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc1.frequency.setValueAtTime(200, ctx.currentTime);
        osc2.frequency.setValueAtTime(240, ctx.currentTime); // 40Hz difference

        gain.gain.setValueAtTime(0.04, ctx.currentTime);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);

        osc1.start();
        osc2.start();
        soundNodesRef.current = [osc1, osc2, gain];
        setActiveSound(type);
      }
    } catch (e) {
      console.warn('Web Audio Ambient error', e);
    }
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progressPct = ((modeDurations[timerMode] - timeLeft) / modeDurations[timerMode]) * 100;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-5 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-extrabold text-slate-100 flex items-center gap-2">
              <Timer className="w-5 h-5 text-rose-400" />
              <span>Focus Pomodoro & Sound Studio</span>
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 uppercase">
              Deep Work Engine
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            25-minute high-focus intervals paired with soothing synthesized ambient sounds to eliminate distractions.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Pomodoro Circular Timer (7 cols) */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-8 border border-slate-800 flex flex-col items-center justify-center space-y-6">
          {/* Mode Switcher */}
          <div className="flex items-center p-1.5 rounded-2xl bg-slate-900 border border-slate-800">
            <button
              onClick={() => setTimerMode('work')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                timerMode === 'work'
                  ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              🎯 Focus Sprint (25m)
            </button>
            <button
              onClick={() => setTimerMode('shortBreak')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                timerMode === 'shortBreak'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              ☕ Rest (5m)
            </button>
            <button
              onClick={() => setTimerMode('longBreak')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                timerMode === 'longBreak'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              🧘 Recharge (15m)
            </button>
          </div>

          {/* Big Circular Timer Display */}
          <div className="relative w-64 h-64 flex items-center justify-center">
            {/* SVG Progress Ring */}
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="128"
                cy="128"
                r="110"
                stroke="currentColor"
                strokeWidth="10"
                fill="transparent"
                className="text-slate-800"
              />
              <circle
                cx="128"
                cy="128"
                r="110"
                stroke="currentColor"
                strokeWidth="10"
                fill="transparent"
                strokeDasharray={2 * Math.PI * 110}
                strokeDashoffset={2 * Math.PI * 110 * (1 - progressPct / 100)}
                strokeLinecap="round"
                className={`transition-all duration-1000 ${
                  timerMode === 'work' ? 'text-rose-500' : timerMode === 'shortBreak' ? 'text-emerald-500' : 'text-indigo-500'
                }`}
              />
            </svg>

            {/* Inner Content */}
            <div className="absolute flex flex-col items-center">
              <span className="text-5xl font-black text-slate-100 font-mono tracking-tighter">
                {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
              </span>
              <span className="text-xs font-bold uppercase tracking-widest text-slate-400 mt-1">
                {timerMode === 'work' ? 'Immersion Mode' : 'Rest Window'}
              </span>
            </div>
          </div>

          {/* Timer Action Buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsRunning(!isRunning)}
              className={`px-8 py-3 rounded-2xl font-extrabold text-sm flex items-center gap-2 shadow-xl transition-all hover:scale-105 ${
                isRunning
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
                  : 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30'
              }`}
            >
              {isRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
              <span>{isRunning ? 'Pause Timer' : 'Start Focus Sprint'}</span>
            </button>

            <button
              onClick={() => {
                setIsRunning(false);
                setTimeLeft(modeDurations[timerMode]);
              }}
              className="p-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 transition-all hover:scale-105"
              title="Reset Timer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>

          {/* Linked Subject & Topic Selector */}
          <div className="w-full max-w-sm pt-4 border-t border-slate-800/80 space-y-2">
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider text-center">
              Linking Focus Time To:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={selectedSubjectId}
                onChange={(e) => setSelectedSubjectId(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-xs font-semibold focus:outline-none focus:border-rose-500"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={selectedTopicName}
                onChange={(e) => setSelectedTopicName(e.target.value)}
                placeholder="Topic name"
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-xs focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Ambient Sound Generator & Focus Stats (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Ambient Sound Matrix */}
          <div className="glass-panel rounded-3xl p-6 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-100 flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-indigo-400" />
                <span>Ambient Focus Sounds</span>
              </h3>
              {activeSound && (
                <button
                  onClick={stopAmbientSound}
                  className="text-[11px] text-rose-400 hover:text-rose-300 font-semibold flex items-center gap-1"
                >
                  <VolumeX className="w-3.5 h-3.5" /> Mute
                </button>
              )}
            </div>

            <p className="text-xs text-slate-400">
              Generated in real-time with Web Audio API to enhance alpha brainwave focus.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { id: 'rain', label: '🌧️ Soft Rain', desc: 'Brown/Pink noise' },
                { id: 'whitenoise', label: '🌊 Deep Waves', desc: 'Frequency mask' },
                { id: 'binaural', label: '🧘 40Hz Binaural', desc: 'Focus oscillator' },
              ].map((sound) => (
                <button
                  key={sound.id}
                  onClick={() => playAmbientSound(sound.id)}
                  className={`p-3.5 rounded-2xl border text-center transition-all ${
                    activeSound === sound.id
                      ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200 font-bold shadow-lg shadow-indigo-500/20'
                      : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <p className="text-xs font-bold">{sound.label}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{sound.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Completed Cycles & XP Rewards */}
          <div className="glass-panel rounded-3xl p-6 border border-slate-800 space-y-4">
            <h3 className="text-sm font-extrabold text-slate-100 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Today's Focus Streak</span>
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 text-center">
                <span className="text-3xl font-black text-rose-400">{completedCycles}</span>
                <p className="text-[10px] text-slate-400 uppercase font-semibold mt-1">
                  Sprints Completed
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 text-center">
                <span className="text-3xl font-black text-amber-400">+{completedCycles * 30}</span>
                <p className="text-[10px] text-slate-400 uppercase font-semibold mt-1">
                  XP Generated
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-indigo-950/20 border border-indigo-800/30 text-xs text-slate-300">
              💡 <strong>Cognitive Rule</strong>: Take a 15-minute long recharge break after every 4 completed Pomodoros to prevent mental fatigue.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
