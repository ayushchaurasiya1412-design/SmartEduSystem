import React, { useState } from 'react';
import {
  GraduationCap, Mail, Lock, Eye, EyeOff, AlertCircle,
  Shield, BookOpen, Users, ArrowLeft, ChevronRight,
  User, CheckCircle2, Zap
} from 'lucide-react';
import api from '../api/config';

// ─── Demo Accounts ────────────────────────────────────────────────────────────
const DEMO_ACCOUNTS = [
  {
    role: 'admin',
    label: 'Admin',
    email: 'admin@smartedu.com',
    password: 'Admin@12345',
    color: 'from-violet-500 to-purple-600',
    bg: 'bg-violet-50 hover:bg-violet-100 border-violet-200',
    dot: 'bg-violet-500',
    text: 'text-violet-700',
    icon: '🛡️',
  },
  {
    role: 'mentor',
    label: 'Mentor',
    email: 'mentor@smartedu.com',
    password: 'Mentor@12345',
    color: 'from-blue-500 to-indigo-600',
    bg: 'bg-blue-50 hover:bg-blue-100 border-blue-200',
    dot: 'bg-blue-500',
    text: 'text-blue-700',
    icon: '👨‍🏫',
  },
  {
    role: 'student',
    label: 'Student',
    email: 'student@smartedu.com',
    password: 'Student@12345',
    color: 'from-emerald-500 to-teal-600',
    bg: 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200',
    dot: 'bg-emerald-500',
    text: 'text-emerald-700',
    icon: '🎓',
  },
];

const ROLES = [
  {
    id: 'admin',
    title: 'Administrator',
    subtitle: 'Manage users, courses & system',
    icon: Shield,
    gradient: 'from-violet-500 to-purple-600',
    cardBorder: 'border-violet-100 hover:border-violet-300',
    cardBg: 'hover:bg-violet-50/50',
    iconBg: 'bg-violet-100',
    iconColor: 'text-violet-600',
    btnGradient: 'from-violet-600 to-purple-600',
    ring: 'focus:ring-violet-500/20 focus:border-violet-500',
    shadow: 'shadow-violet-500/20',
    badge: 'bg-violet-100 text-violet-700 border-violet-200',
    arrowColor: 'text-violet-500',
    illustration: '🛡️',
    features: ['User Management', 'Full Analytics', 'System Control'],
    canRegister: true,
  },
  {
    id: 'mentor',
    title: 'Mentor',
    subtitle: 'Guide students & review applications',
    icon: Users,
    gradient: 'from-blue-500 to-indigo-600',
    cardBorder: 'border-blue-100 hover:border-blue-300',
    cardBg: 'hover:bg-blue-50/50',
    iconBg: 'bg-blue-100',
    iconColor: 'text-blue-600',
    btnGradient: 'from-blue-600 to-indigo-600',
    ring: 'focus:ring-blue-500/20 focus:border-blue-500',
    shadow: 'shadow-blue-500/20',
    badge: 'bg-blue-100 text-blue-700 border-blue-200',
    arrowColor: 'text-blue-500',
    illustration: '👨‍🏫',
    features: ['View Applications', 'Messages', 'Performance'],
    canRegister: true,
  },
  {
    id: 'student',
    title: 'Student',
    subtitle: 'View courses, placements & performance',
    icon: BookOpen,
    gradient: 'from-emerald-500 to-teal-600',
    cardBorder: 'border-emerald-100 hover:border-emerald-300',
    cardBg: 'hover:bg-emerald-50/50',
    iconBg: 'bg-emerald-100',
    iconColor: 'text-emerald-600',
    btnGradient: 'from-emerald-600 to-teal-600',
    ring: 'focus:ring-emerald-500/20 focus:border-emerald-500',
    shadow: 'shadow-emerald-500/20',
    badge: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    arrowColor: 'text-emerald-500',
    illustration: '🎓',
    features: ['My Courses', 'Placements', 'My Progress'],
    canRegister: true,
  },
];

// ─── Shared Input ────────────────────────────────────────────────────────────
const FormInput = ({ label, type = 'text', value, onChange, placeholder, icon: Icon, ring, rightEl, autoFocus, autoComplete }) => (
  <div>
    <label className="block text-sm font-semibold text-gray-700 mb-2">{label}</label>
    <div className="relative">
      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
        <Icon size={16} className="text-gray-400" />
      </div>
      <input
        type={type}
        value={value}
        onChange={onChange}
        required
        autoFocus={autoFocus}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className={`w-full pl-11 ${rightEl ? 'pr-12' : 'pr-4'} py-3.5 border border-gray-200 rounded-2xl focus:ring-2 ${ring} outline-none text-sm transition-all bg-gray-50 placeholder-gray-400 text-gray-900`}
      />
      {rightEl && (
        <div className="absolute inset-y-0 right-0 pr-4 flex items-center">{rightEl}</div>
      )}
    </div>
  </div>
);

// ─── Main Component ──────────────────────────────────────────────────────────
const Login = ({ onLogin }) => {
  // step: 'select' | 'login' | 'register'
  // Remember last used role so returning users skip portal selection
  const [step, setStep] = useState(() => {
    const saved = localStorage.getItem('smartedu_last_role');
    return saved ? 'login' : 'select';
  });
  const [selectedRole, setSelectedRole] = useState(() => {
    return localStorage.getItem('smartedu_last_role') || null;
  });

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ name: '', email: '', password: '', confirm: '' });

  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(null); // email of demo being logged in
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const role = ROLES.find(r => r.id === selectedRole);

  // ── One-click demo login ────────────────────────────────────────
  const handleDemoLogin = async (demo) => {
    setDemoLoading(demo.email);
    setError('');
    try {
      const res = await api.post(`/auth/login`, {
        email: demo.email,
        password: demo.password,
      });
      localStorage.setItem('smartedu_last_role', res.data.role);
      onLogin(res.data);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Demo login failed. Please try again.');
    } finally {
      setDemoLoading(null);
    }
  };

  const goToRole = (roleId, mode) => {
    setSelectedRole(roleId);
    localStorage.setItem('smartedu_last_role', roleId);
    setError('');
    setSuccess('');
    setLoginForm({ email: '', password: '' });
    setRegisterForm({ name: '', email: '', password: '', confirm: '' });
    setStep(mode);
  };

  const handleBack = () => {
    setStep('select');
    setSelectedRole(null);
    localStorage.removeItem('smartedu_last_role');
    setError('');
    setSuccess('');
  };

  // ── Login submit ────────────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post(`/auth/login`, loginForm);
      if (res.data.role !== selectedRole) {
        setError(`This account is a "${res.data.role}" account. Please go back and select the correct portal.`);
        return;
      }
      localStorage.setItem('smartedu_last_role', res.data.role);
      onLogin(res.data);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  // ── Register submit ─────────────────────────────────────────────
  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (registerForm.password !== registerForm.confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (registerForm.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post(`/auth/register`, {
        name: registerForm.name,
        email: registerForm.email,
        password: registerForm.password,
        role: selectedRole,
      });
      localStorage.setItem('smartedu_last_role', selectedRole);
      onLogin(res.data);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === 'string' ? detail : 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ════════════════════════════════════════════════════════════════
  // STEP 1 — Portal Selection
  // ════════════════════════════════════════════════════════════════
  if (step === 'select') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30 flex flex-col items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-violet-100/60 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-100/60 rounded-full blur-3xl" />
          <div className="absolute top-1/2 right-0 w-64 h-64 bg-emerald-100/40 rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 w-full max-w-4xl">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-3xl mb-5 border border-gray-100 shadow-xl shadow-gray-200/60">
              <GraduationCap size={36} className="text-primary-600" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 tracking-tight mb-3">SmartEdu</h1>
            <p className="text-gray-500 text-base font-medium">Smart Education Management Portal</p>
            <p className="text-gray-400 text-sm mt-1">Select your role to sign in or create an account</p>
          </div>

          {/* Role Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {ROLES.map((r) => {
              const Icon = r.icon;
              return (
                <div
                  key={r.id}
                  className={`group relative bg-white border-2 ${r.cardBorder} rounded-3xl overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-gray-200/80`}
                >
                  {/* Top color strip */}
                  <div className={`h-1 bg-gradient-to-r ${r.gradient}`} />

                  <div className="p-7">
                    <div className="text-5xl mb-5 mt-1">{r.illustration}</div>

                    <div className={`inline-flex items-center justify-center w-12 h-12 ${r.iconBg} rounded-2xl mb-4`}>
                      <Icon size={22} className={r.iconColor} />
                    </div>

                    <h3 className="text-xl font-bold text-gray-900 mb-1">{r.title}</h3>
                    <p className="text-gray-500 text-sm leading-relaxed mb-4">{r.subtitle}</p>

                    {/* Feature pills */}
                    <div className="flex flex-wrap gap-1.5 mb-6">
                      {r.features.map(f => (
                        <span key={f} className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${r.badge}`}>{f}</span>
                      ))}
                    </div>

                    {/* Buttons */}
                    <div className="space-y-2">
                      <button
                        onClick={() => goToRole(r.id, 'login')}
                        className={`w-full py-2.5 bg-gradient-to-r ${r.btnGradient} text-white text-sm font-semibold rounded-xl hover:opacity-90 transition-all shadow-md ${r.shadow} flex items-center justify-center gap-2`}
                      >
                        Sign In <ChevronRight size={14} />
                      </button>
                      {r.canRegister ? (
                        <button
                          onClick={() => goToRole(r.id, 'register')}
                          className={`w-full py-2.5 bg-white border-2 ${r.cardBorder} text-sm font-semibold rounded-xl hover:bg-gray-50 transition-all flex items-center justify-center gap-2 ${r.iconColor}`}
                        >
                          Create Account <User size={14} />
                        </button>
                      ) : null}

                      {/* Demo Login — inside the card */}
                      {(() => {
                        const demo = DEMO_ACCOUNTS.find(d => d.role === r.id);
                        if (!demo) return null;
                        const isLoading = demoLoading === demo.email;
                        return (
                          <div className="pt-2 border-t border-dashed border-gray-100">
                            <button
                              onClick={() => handleDemoLogin(demo)}
                              disabled={!!demoLoading}
                              className={`relative w-full py-2.5 rounded-xl border text-xs font-semibold transition-all disabled:opacity-60 disabled:cursor-wait flex items-center justify-between px-3 ${demo.bg}`}
                            >
                              <div className="flex items-center gap-2">
                                <Zap size={12} className={demo.text} />
                                <span className={demo.text}>Demo Login</span>
                              </div>
                              <div className="text-right">
                                <p className="text-gray-400 font-mono text-[10px] leading-tight">{demo.email}</p>
                                <p className="text-gray-400 font-mono text-[10px] leading-tight">{demo.password}</p>
                              </div>
                              {isLoading && (
                                <div className="absolute inset-0 flex items-center justify-center bg-white/70 rounded-xl">
                                  <div className="animate-spin h-4 w-4 border-2 border-gray-400 border-b-transparent rounded-full" />
                                </div>
                              )}
                            </button>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-center text-gray-400 text-xs mt-10">© 2026 SmartEdu Portal · All rights reserved</p>
        </div>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════
  // STEP 2 — Login / Register Form (shared layout)
  // ════════════════════════════════════════════════════════════════
  const isRegister = step === 'register';

  return (
    <div className="min-h-screen flex">
      {/* Left decorative panel */}
      <div className={`hidden lg:flex lg:w-5/12 bg-gradient-to-br ${role.gradient} flex-col items-center justify-center p-12 relative overflow-hidden`}>
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/3 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-black/10 rounded-full translate-y-1/3 -translate-x-1/3" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:40px_40px]" />

        <div className="relative z-10 text-center">
          <div className="text-8xl mb-6">{role.illustration}</div>
          <h2 className="text-3xl font-bold text-white mb-3">{role.title} Portal</h2>
          <p className="text-white/70 text-base max-w-xs leading-relaxed">{role.subtitle}</p>
          <div className="flex flex-wrap gap-2 justify-center mt-6">
            {role.features.map(f => (
              <span key={f} className="px-3 py-1 bg-white/20 text-white rounded-full text-xs font-semibold backdrop-blur-sm">{f}</span>
            ))}
          </div>
        </div>

        <div className="absolute bottom-8 flex items-center gap-2 text-white/50 text-sm">
          <GraduationCap size={16} />
          <span className="font-medium">SmartEdu</span>
        </div>
      </div>

      {/* Right form panel */}
      <div className="w-full lg:w-7/12 bg-white flex items-center justify-center p-6 md:p-12 overflow-y-auto">
        <div className="w-full max-w-sm">
          {/* Back */}
          <button onClick={handleBack} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 transition-colors mb-8 group">
            <ArrowLeft size={15} className="group-hover:-translate-x-0.5 transition-transform" />
            All Portals
          </button>

          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className={`w-10 h-10 bg-gradient-to-br ${role.gradient} rounded-xl flex items-center justify-center`}>
              <GraduationCap size={20} className="text-white" />
            </div>
            <span className="font-bold text-gray-900 text-lg">SmartEdu</span>
          </div>

          {/* Role badge */}
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold mb-6 border ${role.badge}`}>
            {React.createElement(role.icon, { size: 12 })}
            {role.title} Portal
          </div>

          {/* Title */}
          <h2 className="text-3xl font-bold text-gray-900 mb-1">
            {isRegister ? 'Create Account' : 'Welcome back'}
          </h2>
          <p className="text-gray-500 text-sm mb-8">
            {isRegister
              ? `Register as a ${role.title.toLowerCase()} to get started`
              : `Sign in to your ${role.title.toLowerCase()} account`}
          </p>

          {/* Toggle Sign In / Sign Up */}
          {role.canRegister && (
            <div className="flex bg-gray-100 p-1 rounded-2xl gap-1 mb-7">
              <button
                type="button"
                onClick={() => { setStep('login'); setError(''); }}
                className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${!isRegister ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setStep('register'); setError(''); }}
                className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${isRegister ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                Create Account
              </button>
            </div>
          )}

          {/* ── LOGIN FORM ── */}
          {!isRegister && (
            <form onSubmit={handleLogin} className="space-y-5">
              <FormInput
                label="Email Address"
                type="email"
                value={loginForm.email}
                onChange={e => setLoginForm({ ...loginForm, email: e.target.value })}
                placeholder="your@email.com"
                icon={Mail}
                ring={role.ring}
                autoFocus
                autoComplete="email"
              />
              <FormInput
                label="Password"
                type={showPw ? 'text' : 'password'}
                value={loginForm.password}
                onChange={e => setLoginForm({ ...loginForm, password: e.target.value })}
                placeholder="Enter your password"
                icon={Lock}
                ring={role.ring}
                autoComplete="current-password"
                rightEl={
                  <button type="button" onClick={() => setShowPw(!showPw)} className="text-gray-400 hover:text-gray-600 transition-colors">
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                }
              />

              {error && (
                <div className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-100 rounded-2xl text-sm text-red-600">
                  <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3.5 bg-gradient-to-r ${role.btnGradient} text-white font-semibold rounded-2xl transition-all shadow-lg ${role.shadow} hover:opacity-95 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm`}
              >
                {loading
                  ? <><div className="animate-spin h-4 w-4 border-2 border-white/30 border-t-white rounded-full" /> Signing in...</>
                  : `Sign in as ${role.title}`}
              </button>

              {role.canRegister && (
                <p className="text-center text-sm text-gray-500">
                  Don't have an account?{' '}
                  <button type="button" onClick={() => { setStep('register'); setError(''); }} className={`font-semibold ${role.iconColor} hover:underline`}>
                    Create one
                  </button>
                </p>
              )}
            </form>
          )}

          {/* ── REGISTER FORM ── */}
          {isRegister && (
            <form onSubmit={handleRegister} className="space-y-4">
              <FormInput
                label="Full Name"
                type="text"
                value={registerForm.name}
                onChange={e => setRegisterForm({ ...registerForm, name: e.target.value })}
                placeholder="Your full name"
                icon={User}
                ring={role.ring}
                autoFocus
                autoComplete="name"
              />
              <FormInput
                label="Email Address"
                type="email"
                value={registerForm.email}
                onChange={e => setRegisterForm({ ...registerForm, email: e.target.value })}
                placeholder="your@email.com"
                icon={Mail}
                ring={role.ring}
                autoComplete="email"
              />
              <FormInput
                label="Password"
                type={showPw ? 'text' : 'password'}
                value={registerForm.password}
                onChange={e => setRegisterForm({ ...registerForm, password: e.target.value })}
                placeholder="Min. 6 characters"
                icon={Lock}
                ring={role.ring}
                autoComplete="new-password"
                rightEl={
                  <button type="button" onClick={() => setShowPw(!showPw)} className="text-gray-400 hover:text-gray-600 transition-colors">
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                }
              />
              <FormInput
                label="Confirm Password"
                type={showConfirmPw ? 'text' : 'password'}
                value={registerForm.confirm}
                onChange={e => setRegisterForm({ ...registerForm, confirm: e.target.value })}
                placeholder="Re-enter your password"
                icon={Lock}
                ring={role.ring}
                autoComplete="new-password"
                rightEl={
                  <button type="button" onClick={() => setShowConfirmPw(!showConfirmPw)} className="text-gray-400 hover:text-gray-600 transition-colors">
                    {showConfirmPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                }
              />

              {/* Password strength hint */}
              {registerForm.password.length > 0 && (
                <div className="flex items-center gap-2">
                  <div className="flex gap-1 flex-1">
                    {[1, 2, 3].map(i => (
                      <div key={i} className={`h-1 flex-1 rounded-full transition-all ${
                        registerForm.password.length >= i * 4
                          ? i === 1 ? 'bg-red-400' : i === 2 ? 'bg-amber-400' : 'bg-green-500'
                          : 'bg-gray-200'
                      }`} />
                    ))}
                  </div>
                  <span className="text-xs text-gray-400">
                    {registerForm.password.length < 4 ? 'Weak' : registerForm.password.length < 8 ? 'Fair' : 'Strong'}
                  </span>
                </div>
              )}

              {/* Password match check */}
              {registerForm.confirm.length > 0 && (
                <div className={`flex items-center gap-2 text-xs font-medium ${registerForm.password === registerForm.confirm ? 'text-green-600' : 'text-red-500'}`}>
                  <CheckCircle2 size={13} />
                  {registerForm.password === registerForm.confirm ? 'Passwords match' : 'Passwords do not match'}
                </div>
              )}

              {error && (
                <div className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-100 rounded-2xl text-sm text-red-600">
                  <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3.5 bg-gradient-to-r ${role.btnGradient} text-white font-semibold rounded-2xl transition-all shadow-lg ${role.shadow} hover:opacity-95 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm`}
              >
                {loading
                  ? <><div className="animate-spin h-4 w-4 border-2 border-white/30 border-t-white rounded-full" /> Creating account...</>
                  : `Create ${role.title} Account`}
              </button>

              <p className="text-center text-sm text-gray-500">
                Already have an account?{' '}
                <button type="button" onClick={() => { setStep('login'); setError(''); }} className={`font-semibold ${role.iconColor} hover:underline`}>
                  Sign in
                </button>
              </p>
            </form>
          )}

          {/* Admin note */}
          {!role.canRegister && (
            <p className="text-xs text-gray-400 text-center mt-6">
              Admin accounts are created by existing administrators only.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
