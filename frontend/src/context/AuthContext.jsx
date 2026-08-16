import React, { createContext, useContext, useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { authService } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('studypilot_token'));
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((curr) => (curr?.id === toast?.id ? null : curr));
    }, 4000);
  };

  const fireConfetti = () => {
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#6366F1', '#8B5CF6', '#10B981', '#F59E0B'],
      });
    } catch (e) {
      console.log('Confetti error:', e);
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('studypilot_token');
      if (savedToken) {
        try {
          const res = await authService.getMe();
          setUser(res.data);
        } catch (err) {
          console.warn('Failed to restore session, falling back to demo login');
          // Auto demo login so user is never stuck
          try {
            const demoRes = await authService.demoLogin();
            setToken(demoRes.data.access_token);
            setUser(demoRes.data.user);
            localStorage.setItem('studypilot_token', demoRes.data.access_token);
          } catch (e) {
            console.error('Demo fallback failed', e);
          }
        }
      } else {
        // Auto sign-in with demo account for instant SaaS experience
        try {
          const demoRes = await authService.demoLogin();
          setToken(demoRes.data.access_token);
          setUser(demoRes.data.user);
          localStorage.setItem('studypilot_token', demoRes.data.access_token);
        } catch (e) {
          console.error('Initial demo login failed', e);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const res = await authService.login({ email, password });
      setToken(res.data.access_token);
      setUser(res.data.user);
      localStorage.setItem('studypilot_token', res.data.access_token);
      showToast(`Welcome back, ${res.data.user.full_name}! 👋`);
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.detail || 'Login failed. Please check your credentials.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  const register = async (email, password, full_name) => {
    try {
      const res = await authService.register({ email, password, full_name });
      setToken(res.data.access_token);
      setUser(res.data.user);
      localStorage.setItem('studypilot_token', res.data.access_token);
      showToast(`Welcome to StudyPilot AI, ${full_name}! 🚀`);
      fireConfetti();
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.detail || 'Registration failed.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  const demoLogin = async () => {
    try {
      const res = await authService.demoLogin();
      setToken(res.data.access_token);
      setUser(res.data.user);
      localStorage.setItem('studypilot_token', res.data.access_token);
      showToast('Logged in as Alex Turner (Demo Student) 🎓');
      return { success: true };
    } catch (err) {
      showToast('Demo login error', 'error');
      return { success: false };
    }
  };

  const logout = () => {
    localStorage.removeItem('studypilot_token');
    setToken(null);
    setUser(null);
    showToast('Logged out successfully.');
  };

  const updateProfile = async (updates) => {
    try {
      const res = await authService.updateProfile(updates);
      setUser(res.data);
      showToast('Profile and study preferences updated! ⚙️');
      return { success: true };
    } catch (err) {
      showToast('Failed to update profile.', 'error');
      return { success: false };
    }
  };

  const refreshUser = async () => {
    try {
      const res = await authService.getMe();
      setUser(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        toast,
        showToast,
        fireConfetti,
        login,
        register,
        demoLogin,
        logout,
        updateProfile,
        refreshUser,
        isAuthenticated: !!user,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce-short">
          <div
            className={`px-4 py-3 rounded-xl shadow-2xl backdrop-blur-md flex items-center gap-3 border text-sm font-medium ${
              toast.type === 'error'
                ? 'bg-rose-950/90 text-rose-200 border-rose-800/80 shadow-rose-950/50'
                : 'bg-indigo-950/90 text-indigo-100 border-indigo-700/80 shadow-indigo-950/50'
            }`}
          >
            <span>{toast.message}</span>
            <button
              onClick={() => setToast(null)}
              className="text-slate-400 hover:text-white text-xs ml-2"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
