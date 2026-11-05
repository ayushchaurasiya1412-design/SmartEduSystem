import React, { useState, useEffect } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import {
  User, Mail, Phone, Building2, Link2, GitBranch,
  FileText, Edit2, Save, X, Lock, Eye, EyeOff,
  CheckCircle2, AlertCircle, Loader2, Camera, Calendar,
  Shield, BookOpen, GraduationCap, TrendingUp, Award,
  Briefcase, MessageSquare, ClipboardList, Clock,
  Star, ChevronRight, BarChart2, IndianRupee, PenSquare
} from 'lucide-react';
import api from '../api/config';
import { FadeIn } from '../utils/animations';

// ── Role config ───────────────────────────────────────────────
const ROLE_CFG = {
  admin:   { gradient: 'from-violet-500 to-purple-600',  light: 'from-violet-50 to-purple-50',  badge: 'bg-violet-100 text-violet-700 border-violet-200',  icon: <Shield size={14} />,       ring: 'ring-violet-400' },
  mentor:  { gradient: 'from-blue-500 to-indigo-600',    light: 'from-blue-50 to-indigo-50',    badge: 'bg-blue-100 text-blue-700 border-blue-200',         icon: <BookOpen size={14} />,     ring: 'ring-blue-400' },
  student: { gradient: 'from-emerald-500 to-teal-600',   light: 'from-emerald-50 to-teal-50',   badge: 'bg-emerald-100 text-emerald-700 border-emerald-200', icon: <GraduationCap size={14} />, ring: 'ring-emerald-400' },
};

const getInitials = (name = '') =>
  name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() || 'U';

const Toast = ({ show, message, type }) =>
  show ? (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl text-sm font-semibold
      ${type === 'error' ? 'bg-red-600 text-white' : 'bg-green-600 text-white'}`}>
      {type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
      {message}
    </div>
  ) : null;

// ── Input Field ───────────────────────────────────────────────
const InputField = ({ label, value, onChange, placeholder, type = 'text', icon: Icon }) => (
  <div>
    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">{label}</label>
    <div className="relative">
      {Icon && <Icon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />}
      <input type={type} value={value} onChange={onChange} placeholder={placeholder}
        className={`w-full ${Icon ? 'pl-9' : 'pl-4'} pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50 transition-all`}
      />
    </div>
  </div>
);

// ════════════════════════════════════════════════════════════════
const Profile = () => {
  const { user: sessionUser, role } = useOutletContext();

  const [profile, setProfile]   = useState(null);
  const [stats, setStats]       = useState(null);
  const [loading, setLoading]   = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving]     = useState(false);
  const [toast, setToast]       = useState({ show: false, message: '', type: 'success' });
  const [activeTab, setActiveTab] = useState('info'); // 'info' | 'security'

  // Edit form
  const [form, setForm] = useState({ name: '', department: '', phone: '', bio: '', linkedin: '', github: '' });

  // Password
  const [pwForm, setPwForm]         = useState({ current_password: '', new_password: '', confirm: '' });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew]         = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPw, setSavingPw]       = useState(false);

  const showToast = (msg, type = 'success') => {
    setToast({ show: true, message: msg, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3500);
  };

  // ── Load profile + fetch stats ────────────────────────────
  const loadProfile = async () => {
    try {
      const [profRes] = await Promise.all([
        api.get(`/profile/${sessionUser.id}`),
      ]);
      const p = profRes.data;
      setProfile(p);
      setForm({ name: p.name||'', department: p.department||'', phone: p.phone||'', bio: p.bio||'', linkedin: p.linkedin||'', github: p.github||'' });

      // Fetch role-specific stats
      const statsData = {};
      if (role === 'student') {
        const [enrRes, perfRes, attRes, appRes, feeRes, asgRes] = await Promise.allSettled([
          api.get(`/courses/enrollments?student_email=${p.email}`),
          api.get(`/performance/student?email=${p.email}`),
          api.get(`/attendance/summary?student_email=${p.email}`),
          api.get(`/applications?email=${p.email}`),
          api.get(`/fees?student_email=${p.email}`),
          api.get(`/assignments?viewer_email=${p.email}`),
        ]);
        statsData.enrollments   = enrRes.status === 'fulfilled' ? enrRes.value.data.length : 0;
        statsData.avgScore      = perfRes.status === 'fulfilled' ? perfRes.value.data.average_score_percent ?? 0 : 0;
        statsData.attendance    = attRes.status === 'fulfilled' && attRes.value.data.length > 0
          ? Math.round(attRes.value.data.reduce((a, s) => a + (s.percent || 0), 0) / attRes.value.data.length)
          : 0;
        statsData.applications  = appRes.status === 'fulfilled' ? appRes.value.data.length : 0;
        const fees              = feeRes.status === 'fulfilled' ? feeRes.value.data : [];
        statsData.feePending    = fees.filter(f => f.status !== 'Paid').length;
        statsData.assignments   = asgRes.status === 'fulfilled' ? asgRes.value.data.length : 0;
        statsData.submitted     = asgRes.status === 'fulfilled' ? asgRes.value.data.filter(a => a.my_submission).length : 0;
        statsData.graded        = asgRes.status === 'fulfilled' ? asgRes.value.data.filter(a => a.my_submission?.status === 'graded').length : 0;
      } else if (role === 'mentor' || role === 'admin') {
        const [usersRes, coursesRes, asgRes, appRes] = await Promise.allSettled([
          api.get('/users'),
          api.get('/courses'),
          api.get('/assignments'),
          api.get('/applications/detailed'),
        ]);
        const users = usersRes.status === 'fulfilled' ? usersRes.value.data : [];
        statsData.totalUsers    = users.length;
        statsData.students      = users.filter(u => u.role === 'student').length;
        statsData.courses       = coursesRes.status === 'fulfilled' ? coursesRes.value.data.length : 0;
        statsData.assignments   = asgRes.status === 'fulfilled' ? asgRes.value.data.length : 0;
        statsData.applications  = appRes.status === 'fulfilled' ? appRes.value.data.length : 0;
      }
      setStats(statsData);
    } catch {
      showToast('Failed to load profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProfile(); }, []);

  // ── Save profile ──────────────────────────────────────────
  const handleSave = async () => {
    if (!form.name.trim()) { showToast('Name cannot be empty.', 'error'); return; }
    setSaving(true);
    try {
      const res = await api.put(`/profile/${sessionUser.id}`, form);
      setProfile(res.data);
      setEditMode(false);
      showToast('Profile updated!');
      const stored = JSON.parse(localStorage.getItem('smartedu_user') || '{}');
      localStorage.setItem('smartedu_user', JSON.stringify({ ...stored, name: res.data.name }));
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to save.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // ── Change password ───────────────────────────────────────
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.confirm) { showToast('Passwords do not match.', 'error'); return; }
    if (pwForm.new_password.length < 6) { showToast('Minimum 6 characters.', 'error'); return; }
    setSavingPw(true);
    try {
      await api.put(`/profile/${sessionUser.id}/change-password`, {
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      });
      setPwForm({ current_password: '', new_password: '', confirm: '' });
      showToast('Password changed!');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed.', 'error');
    } finally {
      setSavingPw(false);
    }
  };

  const pwStrength = (pw) => {
    if (!pw) return { level: 0, label: '', color: '' };
    if (pw.length < 6)  return { level: 1, label: 'Weak',   color: 'bg-red-400' };
    if (pw.length < 10) return { level: 2, label: 'Fair',   color: 'bg-amber-400' };
    return               { level: 3, label: 'Strong', color: 'bg-green-500' };
  };
  const strength = pwStrength(pwForm.new_password);
  const roleCfg  = ROLE_CFG[role] || ROLE_CFG.student;

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <Loader2 className="animate-spin text-primary-600" size={36} />
    </div>
  );

  // ── Completion % ──────────────────────────────────────────
  const fields   = [profile?.name, profile?.department, profile?.phone, profile?.bio, profile?.linkedin, profile?.github];
  const filled   = fields.filter(Boolean).length;
  const complete = Math.round((filled / fields.length) * 100);

  // ════════════════════════════════════════════════════════════
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Toast {...toast} />

      {/* ══ HERO CARD ══════════════════════════════════════════ */}
      <FadeIn>
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">

        {/* Cover banner — avatar anchored inside at bottom-left */}
        <div className={`h-28 bg-gradient-to-r ${roleCfg.gradient} relative`}>
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[size:28px_28px]" />
          <div className="absolute -bottom-10 -right-10 w-36 h-36 bg-white/10 rounded-full pointer-events-none" />
          <div className="absolute -top-8 -left-8 w-28 h-28 bg-white/10 rounded-full pointer-events-none" />

          {/* Avatar — anchored at bottom-left, half in banner half in content */}
          <div className="absolute bottom-0 left-6 translate-y-1/2">
            <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${roleCfg.gradient} flex items-center justify-center text-white text-2xl font-extrabold shadow-xl border-4 border-white`}>
              {getInitials(profile?.name)}
            </div>
          </div>
        </div>

        {/* Content — top padding accounts for avatar overflow */}
        <div className="px-6 pb-6 pt-14">
          {/* Name row + action buttons */}
          <div className="flex items-start justify-between gap-4 mb-3">
            {/* Name + badges */}
            <div className="min-w-0">
              <h1 className="text-xl font-extrabold text-gray-900 leading-tight">{profile?.name}</h1>
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border capitalize ${roleCfg.badge}`}>
                  {roleCfg.icon} {role}
                </span>
                {profile?.department && (
                  <span className="flex items-center gap-1 text-xs text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full font-medium">
                    <Building2 size={10} /> {profile.department}
                  </span>
                )}
                {profile?.created_at && (
                  <span className="flex items-center gap-1 text-xs text-gray-400">
                    <Calendar size={10} /> Joined {profile.created_at}
                  </span>
                )}
              </div>
            </div>

            {/* Completion ring + Edit/Save buttons */}
            <div className="flex items-center gap-3 flex-shrink-0">
              {/* Ring */}
              <div className="text-center">
                <div className="relative inline-flex items-center justify-center">
                  <svg className="w-11 h-11 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="#f3f4f6" strokeWidth="3" />
                    <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3"
                      stroke={complete >= 80 ? '#10b981' : complete >= 50 ? '#f59e0b' : '#3b82f6'}
                      strokeDasharray={`${complete} ${100 - complete}`}
                      strokeLinecap="round" />
                  </svg>
                  <span className="absolute text-[10px] font-extrabold text-gray-900">{complete}%</span>
                </div>
                <p className="text-[9px] font-semibold text-gray-400 -mt-0.5">Complete</p>
              </div>

              {/* Buttons */}
              {editMode ? (
                <div className="flex gap-2">
                  <button onClick={() => { setEditMode(false); setForm({ name: profile.name||'', department: profile.department||'', phone: profile.phone||'', bio: profile.bio||'', linkedin: profile.linkedin||'', github: profile.github||'' }); }}
                    className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 text-gray-600 text-xs font-bold rounded-xl hover:bg-gray-50 transition-all">
                    <X size={12} /> Cancel
                  </button>
                  <button onClick={handleSave} disabled={saving}
                    className="flex items-center gap-1.5 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-xl shadow-sm disabled:opacity-60 transition-all">
                    {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                    Save
                  </button>
                </div>
              ) : (
                <button onClick={() => setEditMode(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-xs font-bold rounded-xl hover:bg-gray-50 hover:border-primary-300 hover:text-primary-600 transition-all shadow-sm">
                  <Edit2 size={12} /> Edit Profile
                </button>
              )}
            </div>
          </div>

          {/* Bio */}
          {profile?.bio ? (
            <p className="text-sm text-gray-500 leading-relaxed mt-2 max-w-2xl">{profile.bio}</p>
          ) : (
            <p className="text-sm text-gray-300 italic mt-2">No bio added yet. Click Edit Profile → Personal Info tab to add one.</p>
          )}

          {/* Social links — view only */}
          {(profile?.linkedin || profile?.github) && (
            <div className="flex flex-wrap gap-2 mt-3">
              {profile?.linkedin && (
                <a href={profile.linkedin} target="_blank" rel="noreferrer"
                  className="flex items-center gap-1.5 text-xs font-semibold text-primary-600 bg-primary-50 hover:bg-primary-100 px-3 py-1.5 rounded-lg transition-all">
                  <Link2 size={11} /> LinkedIn
                </a>
              )}
              {profile?.github && (
                <a href={profile.github} target="_blank" rel="noreferrer"
                  className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition-all">
                  <GitBranch size={11} /> GitHub
                </a>
              )}
            </div>
          )}
        </div>
      </div>
      </FadeIn>

      {/* ══ STATS ROW ══════════════════════════════════════════ */}
      {stats && (() => {
        const statCards = role === 'student' ? [
          { icon: <BookOpen size={18} className="text-teal-600" />,    bg: 'bg-teal-50',   label: 'Enrolled',    value: stats.enrollments,  to: '/courses' },
          { icon: <TrendingUp size={18} className="text-green-600" />, bg: 'bg-green-50',  label: 'Avg Score',   value: `${stats.avgScore}%`, to: '/performance' },
          { icon: <Clock size={18} className="text-blue-600" />,       bg: 'bg-blue-50',   label: 'Attendance',  value: `${stats.attendance}%`, to: '/attendance' },
          { icon: <Briefcase size={18} className="text-purple-600" />, bg: 'bg-purple-50', label: 'Applied',     value: stats.applications, to: '/placements' },
          { icon: <PenSquare size={18} className="text-orange-600" />, bg: 'bg-orange-50', label: 'Assignments', value: `${stats.submitted}/${stats.assignments}`, to: '/assignments' },
          { icon: <IndianRupee size={18} className="text-red-500" />,  bg: 'bg-red-50',    label: 'Fees Due',    value: stats.feePending,   to: '/fees' },
        ] : [
          { icon: <User size={18} className="text-violet-600" />,      bg: 'bg-violet-50',  label: 'Total Users',  value: stats.totalUsers,   to: '/users' },
          { icon: <GraduationCap size={18} className="text-teal-600"/>,bg: 'bg-teal-50',    label: 'Students',     value: stats.students,     to: '/users' },
          { icon: <BookOpen size={18} className="text-blue-600" />,    bg: 'bg-blue-50',    label: 'Courses',      value: stats.courses,      to: '/courses' },
          { icon: <PenSquare size={18} className="text-orange-600" />, bg: 'bg-orange-50',  label: 'Assignments',  value: stats.assignments,  to: '/assignments' },
          { icon: <Briefcase size={18} className="text-purple-600" />, bg: 'bg-purple-50',  label: 'Applications', value: stats.applications, to: '/placements' },
          { icon: <BarChart2 size={18} className="text-green-600" />,  bg: 'bg-green-50',   label: 'Analytics',    value: '→',                to: '/analytics' },
        ];
        return (
          <FadeIn delay={80}>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {statCards.map((s, i) => (
              <Link key={i} to={s.to}
                className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all group text-center">
                <div className={`w-9 h-9 ${s.bg} rounded-xl flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform`}>
                  {s.icon}
                </div>
                <p className="text-lg font-extrabold text-gray-900">{s.value}</p>
                <p className="text-[10px] text-gray-500 font-semibold mt-0.5">{s.label}</p>
              </Link>
            ))}
          </div>
          </FadeIn>
        );
      })()}

      {/* ══ TWO-COLUMN CONTENT ══════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* ── LEFT: Contact info ─────────────────────────────── */}
        <FadeIn delay={120} className="lg:col-span-2">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Tab bar */}
          <div className="flex border-b border-gray-100">
            {[
              { id: 'info',     label: 'Personal Info', icon: <User size={14} /> },
              { id: 'security', label: 'Security',      icon: <Lock size={14} /> },
            ].map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                className={`flex-1 flex items-center justify-center gap-2 py-4 text-sm font-semibold transition-all
                  ${activeTab === t.id
                    ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50/30'
                    : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'}`}>
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {/* Personal Info Tab */}
          {activeTab === 'info' && (
            <div className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Full Name — editable */}
                {editMode ? (
                  <InputField label="Full Name" value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="Your full name" icon={User} />
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Full Name</label>
                    <div className="flex items-center gap-2 px-3 py-2.5 bg-gray-50 border border-gray-100 rounded-xl">
                      <User size={14} className="text-gray-400 flex-shrink-0" />
                      <span className="text-sm text-gray-700 font-semibold">{profile?.name}</span>
                    </div>
                  </div>
                )}
                {/* Email — always readonly */}
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Email Address</label>
                  <div className="flex items-center gap-2 px-3 py-2.5 bg-gray-50 border border-gray-100 rounded-xl">
                    <Mail size={14} className="text-gray-400 flex-shrink-0" />
                    <span className="text-sm text-gray-600 font-medium truncate">{profile?.email}</span>
                    <span className="ml-auto text-[10px] bg-gray-200 text-gray-500 px-2 py-0.5 rounded-full font-bold flex-shrink-0">locked</span>
                  </div>
                </div>
                {editMode ? (
                  <InputField label="Phone Number" value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    placeholder="+91-9876543210" type="tel" icon={Phone} />
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Phone Number</label>
                    <div className="flex items-center gap-2 px-3 py-2.5 bg-gray-50 border border-gray-100 rounded-xl">
                      <Phone size={14} className="text-gray-400 flex-shrink-0" />
                      <span className={`text-sm font-medium ${profile?.phone ? 'text-gray-700' : 'text-gray-300 italic'}`}>
                        {profile?.phone || 'Not set'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Department */}
                {editMode ? (
                  <InputField label="Department" value={form.department}
                    onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                    placeholder="e.g. Computer Science" icon={Building2} />
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Department</label>
                    <div className="flex items-center gap-2 px-3 py-2.5 bg-gray-50 border border-gray-100 rounded-xl">
                      <Building2 size={14} className="text-gray-400 flex-shrink-0" />
                      <span className={`text-sm font-medium ${profile?.department ? 'text-gray-700' : 'text-gray-300 italic'}`}>
                        {profile?.department || 'Not set'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Role — readonly */}
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Role</label>
                  <div className="flex items-center gap-2 px-3 py-2.5 bg-gray-50 border border-gray-100 rounded-xl">
                    <Shield size={14} className="text-gray-400 flex-shrink-0" />
                    <span className="text-sm text-gray-700 font-medium capitalize">{profile?.role}</span>
                  </div>
                </div>

                {/* LinkedIn */}
                {editMode ? (
                  <InputField label="LinkedIn URL" value={form.linkedin}
                    onChange={e => setForm(f => ({ ...f, linkedin: e.target.value }))}
                    placeholder="https://linkedin.com/in/you" icon={Link2} />
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">LinkedIn</label>
                    <div className="flex items-center gap-2 px-3 py-2.5 bg-gray-50 border border-gray-100 rounded-xl">
                      <Link2 size={14} className="text-gray-400 flex-shrink-0" />
                      {profile?.linkedin
                        ? <a href={profile.linkedin} target="_blank" rel="noreferrer" className="text-sm text-primary-600 font-medium hover:underline truncate">{profile.linkedin.replace('https://', '')}</a>
                        : <span className="text-sm text-gray-300 italic">Not set</span>}
                    </div>
                  </div>
                )}

                {/* GitHub */}
                {editMode ? (
                  <InputField label="GitHub URL" value={form.github}
                    onChange={e => setForm(f => ({ ...f, github: e.target.value }))}
                    placeholder="https://github.com/you" icon={GitBranch} />
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">GitHub</label>
                    <div className="flex items-center gap-2 px-3 py-2.5 bg-gray-50 border border-gray-100 rounded-xl">
                      <GitBranch size={14} className="text-gray-400 flex-shrink-0" />
                      {profile?.github
                        ? <a href={profile.github} target="_blank" rel="noreferrer" className="text-sm text-primary-600 font-medium hover:underline truncate">{profile.github.replace('https://', '')}</a>
                        : <span className="text-sm text-gray-300 italic">Not set</span>}
                    </div>
                  </div>
                )}
              </div>

              {/* Save button */}
              {editMode && (
                <>
                {/* Bio textarea — full width when editing */}
                <div className="mt-1">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Bio</label>
                  <textarea value={form.bio} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
                    placeholder="Write a short bio about yourself..." rows={3} maxLength={300}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50 resize-none" />
                  <p className="text-xs text-gray-400 text-right mt-0.5">{form.bio.length}/300</p>
                </div>
                <div className="flex gap-3 mt-4 pt-4 border-t border-gray-100">
                  <button onClick={() => { setEditMode(false); setForm({ name: profile.name||'', department: profile.department||'', phone: profile.phone||'', bio: profile.bio||'', linkedin: profile.linkedin||'', github: profile.github||'' }); }}
                    className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-all">
                    Cancel
                  </button>
                  <button onClick={handleSave} disabled={saving}
                    className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm">
                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                    Save Changes
                  </button>
                </div>
                </>
              )}
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <form onSubmit={handlePasswordChange} className="p-6 space-y-4">
              <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 flex items-start gap-3">
                <Lock size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-amber-800">Change your password</p>
                  <p className="text-xs text-amber-600 mt-0.5">Use a strong password with at least 8 characters including numbers and symbols.</p>
                </div>
              </div>

              {[
                { label: 'Current Password', key: 'current_password', show: showCurrent, toggle: () => setShowCurrent(s => !s) },
                { label: 'New Password',     key: 'new_password',     show: showNew,     toggle: () => setShowNew(s => !s) },
                { label: 'Confirm Password', key: 'confirm',          show: showConfirm, toggle: () => setShowConfirm(s => !s) },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">{f.label}</label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input type={f.show ? 'text' : 'password'} required
                      value={pwForm[f.key]} onChange={e => setPwForm(p => ({ ...p, [f.key]: e.target.value }))}
                      placeholder={`Enter ${f.label.toLowerCase()}`}
                      className="w-full pl-9 pr-11 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50" />
                    <button type="button" onClick={f.toggle}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                      {f.show ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                  {f.key === 'new_password' && pwForm.new_password && (
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex gap-1 flex-1">
                        {[1,2,3].map(i => (
                          <div key={i} className={`h-1.5 flex-1 rounded-full transition-all ${strength.level >= i ? strength.color : 'bg-gray-200'}`} />
                        ))}
                      </div>
                      <span className="text-xs text-gray-400 font-medium">{strength.label}</span>
                    </div>
                  )}
                  {f.key === 'confirm' && pwForm.confirm && (
                    <div className={`flex items-center gap-1.5 mt-1.5 text-xs font-semibold ${pwForm.new_password === pwForm.confirm ? 'text-green-600' : 'text-red-500'}`}>
                      <CheckCircle2 size={12} />
                      {pwForm.new_password === pwForm.confirm ? 'Passwords match' : 'Passwords do not match'}
                    </div>
                  )}
                </div>
              ))}

              <button type="submit" disabled={savingPw}
                className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm">
                {savingPw ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />}
                Update Password
              </button>
            </form>
          )}
        </div>
        </FadeIn>

        {/* ── RIGHT: Quick info + links ───────────────────────── */}
        <div className="space-y-4">

          {/* Account info card */}
          <FadeIn delay={160}>
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-extrabold text-gray-900 mb-4 flex items-center gap-2">
              <div className="w-6 h-6 bg-primary-50 rounded-lg flex items-center justify-center">
                <User size={12} className="text-primary-600" />
              </div>
              Account Details
            </h3>
            <div className="space-y-3">
              {[
                { label: 'Account ID',  value: profile?.id?.slice(0, 12) + '...', mono: true },
                { label: 'Role',        value: profile?.role,  capitalize: true },
                { label: 'Joined',      value: profile?.created_at },
                { label: 'Status',      value: 'Active', green: true },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <span className="text-xs text-gray-400 font-medium">{item.label}</span>
                  <span className={`text-xs font-bold ${item.mono ? 'font-mono text-gray-500' : item.green ? 'text-green-600' : item.capitalize ? 'capitalize text-gray-700' : 'text-gray-700'}`}>
                    {item.green ? (
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
                        {item.value}
                      </span>
                    ) : item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
          </FadeIn>

          {/* Profile completion card */}
          <FadeIn delay={200}>
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-extrabold text-gray-900 mb-4 flex items-center gap-2">
              <div className="w-6 h-6 bg-amber-50 rounded-lg flex items-center justify-center">
                <Star size={12} className="text-amber-500" />
              </div>
              Profile Completion
            </h3>
            <div className="space-y-2">
              {[
                { label: 'Full Name',     done: !!profile?.name },
                { label: 'Department',    done: !!profile?.department },
                { label: 'Phone Number',  done: !!profile?.phone },
                { label: 'Bio',           done: !!profile?.bio },
                { label: 'LinkedIn',      done: !!profile?.linkedin },
                { label: 'GitHub',        done: !!profile?.github },
              ].map(item => (
                <div key={item.label} className="flex items-center gap-2.5 py-1">
                  <div className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${item.done ? 'bg-green-100' : 'bg-gray-100'}`}>
                    {item.done
                      ? <CheckCircle2 size={10} className="text-green-600" />
                      : <X size={8} className="text-gray-300" />}
                  </div>
                  <span className={`text-xs font-medium ${item.done ? 'text-gray-700' : 'text-gray-400'}`}>{item.label}</span>
                  {!item.done && (
                    <button onClick={() => setEditMode(true)}
                      className="ml-auto text-[10px] text-primary-500 font-bold hover:underline">Add</button>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-4 pt-3 border-t border-gray-50">
              <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                <span className="font-medium">Progress</span>
                <span className="font-bold">{filled}/{fields.length}</span>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-700 ${complete >= 80 ? 'bg-green-500' : complete >= 50 ? 'bg-amber-400' : 'bg-primary-500'}`}
                  style={{ width: `${complete}%` }} />
              </div>
            </div>
          </div>
          </FadeIn>

          {/* Quick nav links */}
          <FadeIn delay={240}>
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-5">
            <h3 className="text-sm font-extrabold text-gray-900 mb-3 flex items-center gap-2">
              <div className="w-6 h-6 bg-indigo-50 rounded-lg flex items-center justify-center">
                <ChevronRight size={12} className="text-indigo-600" />
              </div>
              Quick Links
            </h3>
            <div className="space-y-1">
              {[
                { to: '/dashboard',   icon: <BarChart2 size={14} />,    label: 'Dashboard',    color: 'text-primary-600 bg-primary-50' },
                { to: '/performance', icon: <TrendingUp size={14} />,   label: 'My Performance', color: 'text-green-600 bg-green-50' },
                { to: '/courses',     icon: <BookOpen size={14} />,     label: 'My Courses',   color: 'text-teal-600 bg-teal-50' },
                { to: '/placements',  icon: <Briefcase size={14} />,    label: 'Placements',   color: 'text-purple-600 bg-purple-50' },
                { to: '/messages',    icon: <MessageSquare size={14} />, label: 'Messages',    color: 'text-sky-600 bg-sky-50' },
                { to: '/settings',    icon: <Shield size={14} />,       label: 'Settings',     color: 'text-gray-600 bg-gray-100' },
              ].map(link => (
                <Link key={link.to} to={link.to}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 transition-colors group">
                  <div className={`w-7 h-7 ${link.color} rounded-lg flex items-center justify-center flex-shrink-0`}>
                    {link.icon}
                  </div>
                  <span className="text-sm font-medium text-gray-700 group-hover:text-gray-900">{link.label}</span>
                  <ChevronRight size={13} className="ml-auto text-gray-300 group-hover:text-gray-500 transition-colors" />
                </Link>
              ))}
            </div>
          </div>
          </FadeIn>
        </div>
      </div>
    </div>
  );
};

export default Profile;
