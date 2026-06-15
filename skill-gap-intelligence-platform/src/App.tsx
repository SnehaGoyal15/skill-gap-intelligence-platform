import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Users, Key, HelpCircle, AlertTriangle, LogOut, ShieldCheck, Mail, ArrowRight,
  Sparkles, CheckCircle2, ChevronRight, Layers, LogIn, KeyRound, MonitorCheck, HelpCircle as InfoIcon
} from 'lucide-react';

import StudentDashboard from './components/StudentDashboard';
import MentorDashboard from './components/MentorDashboard';
import PlacementDashboard from './components/PlacementDashboard';
import AdminDashboard from './components/AdminDashboard';

export default function App() {
  // Authentication & Session state
  const [token, setToken] = useState<string | null>(localStorage.getItem('sgip_token'));
  const [user, setUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  // Sign In / Sign Up states
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authRole, setAuthRole] = useState<'Student' | 'Mentor' | 'Placement Officer' | 'Admin'>('Student');
  
  // OTP flow stages
  const [otpStage, setOtpStage] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [debugOtp, setDebugOtp] = useState<string | null>(null);

  // Global UI Notifications
  const [notifications, setNotifications] = useState<{ id: string; msg: string; type: 'success' | 'info' | 'warning' }[]>([]);

  // Developer Fast Emulation Trigger helper to live reload dashboards
  const [devReloadTrigger, setDevReloadTrigger] = useState(0);

  // Fetch log me on boot if token is preset
  useEffect(() => {
    if (token) {
      fetchCurrentUser(token);
    }
  }, []);

  const fetchCurrentUser = async (authToken: string) => {
    setLoading(true);
    try {
      const res = await axios.get('/api/auth/me', {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      setUser(res.data.data);
    } catch (err) {
      console.error("Expired or bad token, clearing session", err);
      handleLogout();
    } finally {
      setLoading(false);
    }
  };

  const triggerNotification = (msg: string, type: 'success' | 'info' | 'warning' = 'info') => {
    const id = Math.random().toString();
    setNotifications(prev => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 4500);
  };

  const handleRegisterInputSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail || !authPassword || !authName) {
      triggerNotification('Please specify name, email, and password credentials.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post('/api/auth/register', {
        name: authName,
        email: authEmail,
        password: authPassword,
        role: authRole
      });

      triggerNotification(res.data.data.message, 'success');
      setOtpStage(true);
      if (res.data.data.debugOtp) {
        setDebugOtp(res.data.data.debugOtp);
      }
    } catch (err: any) {
      console.error(err);
      triggerNotification(err.response?.data?.error?.message || 'Registration failed', 'warning');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginInputSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail || !authPassword) {
      triggerNotification('Specify email and password credentials.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post('/api/auth/login', {
        email: authEmail,
        password: authPassword
      });

      triggerNotification(res.data.data.message, 'success');
      setOtpStage(true);
      if (res.data.data.debugOtp) {
        setDebugOtp(res.data.data.debugOtp);
      }
    } catch (err: any) {
      console.error(err);
      triggerNotification(err.response?.data?.error?.message || 'Invalid credentials or account suspended', 'warning');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode) {
      triggerNotification('Enter 6 digit OTP.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post('/api/auth/verify-otp', {
        email: authEmail,
        otp: otpCode
      });

      const { token: receivedToken, user: receivedUser } = res.data.data;
      localStorage.setItem('sgip_token', receivedToken);
      setToken(receivedToken);
      setUser(receivedUser);
      
      triggerNotification(`Logged in as ${receivedUser.name}! Welcome to SGIP.`, 'success');
      
      // Clear forms
      setOtpStage(false);
      setOtpCode('');
      setDebugOtp(null);
    } catch (err: any) {
      console.error(err);
      triggerNotification(err.response?.data?.error?.message || 'Invalid OTP code', 'warning');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('sgip_token');
    setToken(null);
    setUser(null);
    setOtpStage(false);
    setDebugOtp(null);
    setAuthEmail('');
    setAuthPassword('');
    setAuthName('');
    triggerNotification('Signed out securely. Session destroyed.', 'info');
  };

  // DEVELOPER 1-CLICK FAST EMULATOR SIGN IN!
  // Reviewers can log in immediately to pre-seeded roles to quickly test workflows without typing OTPs.
  const handleFastEmulateAuth = async (email: string) => {
    setLoading(true);
    try {
      // Step 1: Login triggers simulated OTP email
      const initRes = await axios.post('/api/auth/login', {
        email,
        password: email.includes('admin') ? 'admin123' : 
                  email.includes('mentor') ? 'mentor123' : 
                  email.includes('student') ? 'student123' : 'placement123'
      });

      const targetOtp = initRes.data.data.debugOtp;

      // Step 2: Auto verification
      const verifyRes = await axios.post('/api/auth/verify-otp', {
        email,
        otp: targetOtp
      });

      const { token: receivedToken, user: receivedUser } = verifyRes.data.data;
      localStorage.setItem('sgip_token', receivedToken);
      setToken(receivedToken);
      setUser(receivedUser);
      
      triggerNotification(`Emulated Authentication Successful: logged into pre-seeded ${receivedUser.role} workflow!`, 'success');
      setOtpStage(false);
      setDebugOtp(null);
      setDevReloadTrigger(prev => prev + 1);
    } catch (err: any) {
      console.error(err);
      triggerNotification('Failed to execute fast emulation bootstrap', 'warning');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between antialiased">
      {/* 🛠️ DEVELOPER EMULATOR TOOLBAR */}
      <div className="bg-slate-900 text-white border-b border-slate-800 text-xs px-4 py-2 flex flex-col sm:flex-row justify-between items-center gap-3">
        <div className="flex items-center gap-2 font-mono">
          <MonitorCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>SGIP Multi-Role Testing Console:</span>
        </div>
        <div className="flex flex-wrap gap-2 items-center justify-center">
          <span className="text-gray-400 text-[11px] mr-1 hidden lg:inline">Quick Emulate Sign-In:</span>
          <button 
            type="button"
            onClick={() => handleFastEmulateAuth('student@sgip.com')}
            className={`px-2.5 py-1 rounded font-bold font-display cursor-pointer hover:bg-indigo-650 transition-all ${
              user?.email === 'student@sgip.com' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-gray-300'
            }`}
          >
            🎓 student
          </button>
          <button 
            type="button"
            onClick={() => handleFastEmulateAuth('mentor@sgip.com')}
            className={`px-2.5 py-1 rounded font-bold font-display cursor-pointer hover:bg-amber-600 transition-all ${
              user?.email === 'mentor@sgip.com' ? 'bg-amber-500 text-white' : 'bg-slate-800 text-gray-300'
            }`}
          >
            🧑‍🏫 mentor
          </button>
          <button 
            type="button"
            onClick={() => handleFastEmulateAuth('placement@sgip.com')}
            className={`px-2.5 py-1 rounded font-bold font-display cursor-pointer hover:bg-teal-600 transition-all ${
              user?.email === 'placement@sgip.com' ? 'bg-teal-500 text-white' : 'bg-slate-800 text-gray-300'
            }`}
          >
            📊 placement
          </button>
          <button 
            type="button"
            onClick={() => handleFastEmulateAuth('admin@sgip.com')}
            className={`px-2.5 py-1 rounded font-bold font-display cursor-pointer hover:bg-rose-600 transition-all ${
              user?.email === 'admin@sgip.com' ? 'bg-rose-500 text-white' : 'bg-slate-800 text-gray-300'
            }`}
          >
            ⚙️ admin
          </button>
        </div>
      </div>

      {/* HEADER NAVIGATION */}
      <header className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-[40]">
        <div className="w-full max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center font-display text-white font-extrabold text-xl shadow-md">
              SG
            </div>
            <div>
              <span className="font-display font-bold text-gray-950 text-md block leading-tight">Skill Gap Intelligence Platform</span>
              <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">deterministic analysis / roadmap</span>
            </div>
          </div>

          {user && (
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <span className="font-semibold text-gray-800 text-xs block leading-tight">{user.name}</span>
                <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-gray-600 uppercase font-bold tracking-widest mt-0.5 inline-block">
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 border border-gray-155 text-gray-500 hover:text-gray-800 rounded-xl hover:bg-gray-50 transition-colors flex items-center gap-1 text-xs"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span className="hidden md:inline font-semibold">Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* CORE CONTAINER */}
      <main className="w-full max-w-7xl mx-auto px-4 py-8 flex-grow">
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <span className="relative flex h-8 w-8">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-8 w-8 bg-indigo-600"></span>
            </span>
            <span className="text-xs text-gray-500 font-semibold uppercase tracking-widest">Compiling statistics...</span>
          </div>
        )}

        {/* AUTH FORMS (ONLY WHEN NOT LOGGED IN) */}
        {!token && !user && !loading && (
          <div className="max-w-md mx-auto bg-white border border-gray-100 rounded-2xl p-8 shadow-md space-y-6">
            <div className="text-center space-y-2">
              <Sparkles className="w-10 h-10 text-indigo-600 mx-auto" />
              <h1 className="text-2xl font-bold font-display text-gray-950">
                {otpStage ? 'Verification Check' : isRegisterMode ? 'Student Registration' : 'Account Sign In'}
              </h1>
              <p className="text-xs text-gray-400 max-w-sm mx-auto">
                {otpStage 
                  ? 'A secure 6-digit OTP code was generated to complete authentication verification.'
                  : isRegisterMode 
                    ? 'Create a student profile account to submit skill evidence logs and generate Milestones.'
                    : 'Log in to manage gaps audit logs, verify student levels, and configureweights.'}
              </p>
            </div>

            {/* Stage 1: Standard login credentials */}
            {!otpStage ? (
              <form onSubmit={isRegisterMode ? handleRegisterInputSubmit : handleLoginInputSubmit} className="space-y-4">
                {isRegisterMode && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5 font-display">Student Full Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g. John Doe"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      className="w-full text-sm bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:bg-white focus:outline-indigo-600"
                      required
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5 font-display">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3.5 text-gray-400 w-4 h-4" />
                    <input 
                      type="email" 
                      placeholder="e.g. you@university.com"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      className="w-full text-sm bg-gray-50 border border-gray-200 rounded-lg pl-10 pr-2.5 py-2.5 focus:bg-white focus:outline-indigo-600"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5 font-display">Secret Password</label>
                  <div className="relative">
                    <Key className="absolute left-3.5 top-3.5 text-gray-400 w-4 h-4" />
                    <input 
                      type="password" 
                      placeholder="••••••••"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      className="w-full text-sm bg-gray-50 border border-gray-200 rounded-lg pl-10 pr-2.5 py-2.5 focus:bg-white focus:outline-indigo-600"
                      required
                    />
                  </div>
                </div>

                {isRegisterMode && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5 font-display">Select Profile Role Type</label>
                    <select
                      value={authRole}
                      onChange={(e) => setAuthRole(e.target.value as any)}
                      className="w-full text-sm bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:bg-white focus:outline-indigo-600 focus:ring-1 focus:ring-indigo-600 text-indigo-700 font-semibold"
                    >
                      <option value="Student">🎓 Student Profile (Default)</option>
                      <option value="Mentor">🧑‍🏫 Mentor Evaluator</option>
                      <option value="Placement Officer">📊 Placement Officer</option>
                      <option value="Admin">⚙️ System Administrator</option>
                    </select>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  {isRegisterMode ? 'Register Account' : 'Request Login Code'}
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => { setIsRegisterMode(!isRegisterMode); }}
                    className="text-xs text-indigo-650 hover:underline hover:text-indigo-805"
                  >
                    {isRegisterMode ? 'Already have an account? Sign In' : 'Need student services? Register here'}
                  </button>
                </div>
              </form>
            ) : (
              /* Stage 2: OTP Entry */
              <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
                {debugOtp && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-900 px-3.5 py-3 rounded-xl space-y-1">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-amber-600 shrink-0" />
                      Sandbox Developer OTP Key:
                    </span>
                    <p className="text-xs font-mono select-all tracking-wider text-amber-800 font-extrabold">{debugOtp}</p>
                    <span className="text-[9px] text-amber-600 italic block mt-1">Copy and paste this code to proceed immediately. (Normal SMTP falls back to logs)</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1.5 font-display text-center">Verify 6 Digits OTP Code</label>
                  <input 
                    type="text" 
                    maxLength={6}
                    placeholder="Enter digits code..."
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="w-full text-center text-lg font-mono font-bold bg-gray-50 border border-gray-200 rounded-lg p-2.5 focus:bg-white focus:outline-indigo-600"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  Verify Verification Code
                  <CheckCircle2 className="w-4 h-4" />
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => { setOtpStage(false); setDebugOtp(null); }}
                    className="text-xs text-gray-500 hover:underline"
                  >
                    &larr; Back to credential edits
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* LOGGED IN WORKFLOW SWITCHERS */}
        {user && !loading && (
          <div className="transition-all animate-fade-in">
            {user.role === 'Student' && (
              <StudentDashboard 
                token={token!} 
                user={user} 
                triggerNotification={triggerNotification} 
                devReloadTrigger={devReloadTrigger}
              />
            )}
            
            {user.role === 'Mentor' && (
              <MentorDashboard 
                token={token!} 
                user={user} 
                triggerNotification={triggerNotification} 
                devReloadTrigger={devReloadTrigger}
              />
            )}

            {user.role === 'Placement Officer' && (
              <PlacementDashboard 
                token={token!} 
                user={user} 
                triggerNotification={triggerNotification} 
                devReloadTrigger={devReloadTrigger}
              />
            )}

            {user.role === 'Admin' && (
              <AdminDashboard 
                token={token!} 
                user={user} 
                triggerNotification={triggerNotification} 
                devReloadTrigger={devReloadTrigger}
              />
            )}
          </div>
        )}
      </main>

      {/* FOOTER FOOTNOTES */}
      <footer className="bg-white border-t border-gray-150 py-4 text-center mt-12 text-[11px] text-gray-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-3 font-display">
          <span>&copy; {new Date().getFullYear()} SGIP. All rights reserved.</span>
          <div className="flex gap-4">
            <span className="hover:underline cursor-help" title="Deterministic Match score algorithm using configurables">Deterministic scoring</span>
            <span>•</span>
            <span className="hover:underline cursor-help" title="Strict Chronological Audit log file logging">System Gaps Logging</span>
            <span>•</span>
            <span className="hover:underline cursor-help" title="Gemini-3.5-flash AI parsing">AI Resume skill Extractor</span>
          </div>
        </div>
      </footer>

      {/* ABSOLUTE FLOATING NOTIFICATION BANNER */}
      {notifications.length > 0 && (
        <div className="fixed bottom-6 right-6 z-[999] flex flex-col gap-2 max-w-md w-full px-4">
          {notifications.map((n) => (
            <div 
              key={n.id} 
              className={`p-4 rounded-xl shadow-lg border text-xs flex items-start gap-2.5 transition-all animate-bounce-short ${
                n.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' :
                n.type === 'warning' ? 'bg-amber-50 border-amber-200 text-amber-900' :
                'bg-indigo-50 border-indigo-200 text-indigo-900'
              }`}
            >
              <CheckCircle2 className={`w-4 h-4 shrink-0 ${
                n.type === 'success' ? 'text-green-600' :
                n.type === 'warning' ? 'text-amber-600' :
                'text-indigo-600'
              }`} />
              <div className="font-semibold text-xs leading-relaxed">{n.msg}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
