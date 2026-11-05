import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  User, Mail, Lock, Shield, Bell, Palette,
  Save, CheckCircle, Eye, EyeOff, LogOut,
  GraduationCap, AlertCircle
} from 'lucide-react';
import api from '../api/config';
import { FadeIn, FadeInGroup, ScaleIn } from '../utils/animations';

const THEMES = [
  { name: 'Blue', value: 'blue', color: '#2563eb' },
  { name: 'Purple', value: 'purple', color: '#7c3aed' },
  { name: 'Green', value: 'green', color: '#059669' },
  { name: 'Red', value: 'red', color: '#dc2626' },
];

const Settings = () => {
  const { user, role } = useOutletContext();
  const [activeTab, setActiveTab] = useState('profile');
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  // Profile form
  const [profileForm, setProfileForm] = useState({ name: user.name, email: user.email });
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form
  const [passwordForm, setPasswordForm] = useState({ current: '', newPass: '', confirm: '' });
  const [showPw, setShowPw] = useState({ current: false, new: false, confirm: false });
  const [savingPw, setSavingPw] = useState(false);
  const [pwError, setPwError] = useState('');

  // Preferences
  const [prefs, setPrefs] = useState({
    emailNotifications: true,
    activityAlerts: true,
    placementAlerts: true,
    noticeAlerts: true,
    theme: 'blue',
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Load preferences from backend on mount
  useEffect(() => {
    api.get(`/settings/preferences/${user.id}`)
      .then(res => setPrefs({
        emailNotifications: res.data.email_notifications,
        activityAlerts:     res.data.activity_alerts,
        placementAlerts:    res.data.placement_alerts,
        noticeAlerts:       res.data.notice_alerts,
        theme:              res.data.theme,
      }))
      .catch(() => {}); // silently use defaults
  }, [user.id]);

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3500);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.put(`/users/${user.id}`, {
        name: profileForm.name,
        email: profileForm.email,
      });
      showToast('Profile updated successfully!');
    } catch (err) {
      const msg = err.response?.data?.detail;
      showToast(typeof msg === 'string' ? msg : 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (passwordForm.newPass !== passwordForm.confirm) {
      setPwError('New passwords do not match.');
      return;
    }
    if (passwordForm.newPass.length < 6) {
      setPwError('Password must be at least 6 characters.');
      return;
    }
    setSavingPw(true);
    try {
      await api.put(`/users/${user.id}`, {
        password: passwordForm.newPass,
      });
      setPasswordForm({ current: '', newPass: '', confirm: '' });
      showToast('Password updated successfully!');
    } catch {
      showToast('Failed to update password.', 'error');
    } finally {
      setSavingPw(false);
    }
  };

  const roleBadge = {
    admin: 'bg-purple-100 text-purple-700 border-purple-200',
    mentor: 'bg-blue-100 text-blue-700 border-blue-200',
    student: 'bg-green-100 text-green-700 border-green-200',
  };

  const roleGradient = {
    admin: 'from-purple-500 to-purple-700',
    mentor: 'from-blue-500 to-blue-700',
    student: 'from-primary-500 to-primary-700',
  };

  const getInitials = (name) =>
    name ? name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase() : 'U';

  const tabs = [
    { id: 'profile', icon: <User size={16} />, label: 'Profile' },
    { id: 'security', icon: <Lock size={16} />, label: 'Security' },
    { id: 'notifications', icon: <Bell size={16} />, label: 'Notifications' },
    { id: 'appearance', icon: <Palette size={16} />, label: 'Appearance' },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <FadeIn>
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500 mt-1 text-sm">Manage your account and preferences</p>
      </div>
      </FadeIn>

      {/* Profile card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex items-center gap-5">
        <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${roleGradient[role] || roleGradient.student} flex items-center justify-center text-white font-bold text-xl shadow-lg`}>
          {getInitials(user.name)}
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900">{user.name}</h2>
          <p className="text-gray-500 text-sm">{user.email}</p>
          <span className={`inline-block mt-1 text-xs font-bold px-2.5 py-0.5 rounded-full border capitalize ${roleBadge[role]}`}>
            {role}
          </span>
        </div>
      </div>

      <FadeIn delay={80}>
      <div className="flex gap-6">
        {/* Sidebar tabs */}
        <div className="w-48 flex-shrink-0 space-y-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                activeTab === t.id
                  ? 'bg-primary-600 text-white shadow-sm shadow-primary-500/30'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <span className={activeTab === t.id ? 'text-white' : 'text-gray-400'}>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1">
          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h3 className="font-bold text-gray-900 mb-5 flex items-center gap-2">
                <User size={18} className="text-primary-600" /> Profile Information
              </h3>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Role</label>
                  <input
                    type="text"
                    value={role}
                    disabled
                    className="w-full px-4 py-2.5 border border-gray-100 rounded-xl text-sm bg-gray-50 text-gray-400 capitalize cursor-not-allowed"
                  />
                  <p className="text-xs text-gray-400 mt-1">Role can only be changed by an administrator.</p>
                </div>
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition text-sm shadow-sm shadow-primary-500/30 disabled:opacity-60"
                  >
                    {savingProfile ? (
                      <><div className="animate-spin h-4 w-4 border-2 border-white border-b-transparent rounded-full" /> Saving...</>
                    ) : (
                      <><Save size={15} /> Save Changes</>
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h3 className="font-bold text-gray-900 mb-5 flex items-center gap-2">
                <Shield size={18} className="text-primary-600" /> Security Settings
              </h3>
              <form onSubmit={handleSavePassword} className="space-y-4">
                {[
                  { label: 'Current Password', key: 'current', field: 'current' },
                  { label: 'New Password', key: 'new', field: 'newPass' },
                  { label: 'Confirm New Password', key: 'confirm', field: 'confirm' },
                ].map(({ label, key, field }) => (
                  <div key={key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
                    <div className="relative">
                      <input
                        type={showPw[key] ? 'text' : 'password'}
                        value={passwordForm[field]}
                        onChange={(e) => setPasswordForm({ ...passwordForm, [field]: e.target.value })}
                        required
                        placeholder="••••••••"
                        className="w-full px-4 py-2.5 pr-11 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw((prev) => ({ ...prev, [key]: !prev[key] }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPw[key] ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>
                ))}

                {pwError && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600">
                    <AlertCircle size={15} className="flex-shrink-0" /> {pwError}
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingPw}
                    className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition text-sm shadow-sm shadow-primary-500/30 disabled:opacity-60"
                  >
                    {savingPw ? (
                      <><div className="animate-spin h-4 w-4 border-2 border-white border-b-transparent rounded-full" /> Updating...</>
                    ) : (
                      <><Lock size={15} /> Update Password</>
                    )}
                  </button>
                </div>
              </form>

              <div className="mt-6 pt-6 border-t border-gray-100">
                <h4 className="text-sm font-bold text-gray-700 mb-3">Account Information</h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Account ID</span>
                    <span className="font-mono text-xs text-gray-700 bg-gray-100 px-2 py-0.5 rounded">{user.id}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Account Status</span>
                    <span className="text-green-600 font-semibold text-xs">Active</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Role</span>
                    <span className="capitalize text-gray-700 font-medium">{role}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h3 className="font-bold text-gray-900 mb-5 flex items-center gap-2">
                <Bell size={18} className="text-primary-600" /> Notification Preferences
              </h3>
              <div className="space-y-4">
                {[
                  { key: 'emailNotifications', label: 'Email Notifications', desc: 'Receive notifications via email' },
                  { key: 'activityAlerts', label: 'Activity Alerts', desc: 'Get alerts for new activities' },
                  { key: 'placementAlerts', label: 'Placement Alerts', desc: 'Notify when new opportunities are posted' },
                  { key: 'noticeAlerts', label: 'Notice Alerts', desc: 'Get notified when new notices are added' },
                ].map(({ key, label, desc }) => (
                  <div key={key} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{label}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPrefs((prev) => ({ ...prev, [key]: !prev[key] }))}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${prefs[key] ? 'bg-primary-600' : 'bg-gray-300'}`}
                    >
                      <span className={`inline-block h-4 w-4 rounded-full bg-white shadow-md transform transition-transform ${prefs[key] ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-gray-100">
                <button
                  onClick={async () => {
                    setSavingPrefs(true);
                    try {
                      await api.put(`/settings/preferences/${user.id}`, {
                        email_notifications: prefs.emailNotifications,
                        activity_alerts:     prefs.activityAlerts,
                        placement_alerts:    prefs.placementAlerts,
                        notice_alerts:       prefs.noticeAlerts,
                        theme:               prefs.theme,
                      });
                      showToast('Notification preferences saved!');
                    } catch { showToast('Failed to save.', 'error'); }
                    finally { setSavingPrefs(false); }
                  }}
                  disabled={savingPrefs}
                  className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition text-sm shadow-sm shadow-primary-500/30 disabled:opacity-60"
                >
                  {savingPrefs ? <><div className="animate-spin h-4 w-4 border-2 border-white border-b-transparent rounded-full" />Saving…</> : <><Save size={15} /> Save Preferences</>}
                </button>
              </div>
            </div>
          )}

          {/* Appearance Tab */}
          {activeTab === 'appearance' && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h3 className="font-bold text-gray-900 mb-5 flex items-center gap-2">
                <Palette size={18} className="text-primary-600" /> Appearance
              </h3>
              <div>
                <p className="text-sm font-medium text-gray-700 mb-3">Theme Color</p>
                <div className="grid grid-cols-4 gap-3">
                  {THEMES.map((theme) => (
                    <button
                      key={theme.value}
                      onClick={() => setPrefs((prev) => ({ ...prev, theme: theme.value }))}
                      className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all ${prefs.theme === theme.value ? 'border-gray-400 shadow-md' : 'border-gray-100 hover:border-gray-200'}`}
                    >
                      <div className="w-8 h-8 rounded-full shadow-md" style={{ backgroundColor: theme.color }} />
                      <span className="text-xs font-medium text-gray-700">{theme.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-6">
                <p className="text-sm font-medium text-gray-700 mb-3">System Info</p>
                <div className="bg-gray-50 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Platform</span>
                    <span className="font-medium text-gray-700">SmartEdu Portal v1.0</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Backend</span>
                    <span className="font-medium text-gray-700">FastAPI + Python</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Frontend</span>
                    <span className="font-medium text-gray-700">React + Vite + Tailwind</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Build Year</span>
                    <span className="font-medium text-gray-700">2026</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-100">
                <button
                  onClick={async () => {
                    setSavingPrefs(true);
                    try {
                      await api.put(`/settings/preferences/${user.id}`, {
                        email_notifications: prefs.emailNotifications,
                        activity_alerts:     prefs.activityAlerts,
                        placement_alerts:    prefs.placementAlerts,
                        notice_alerts:       prefs.noticeAlerts,
                        theme:               prefs.theme,
                      });
                      showToast('Appearance settings saved!');
                    } catch { showToast('Failed to save.', 'error'); }
                    finally { setSavingPrefs(false); }
                  }}
                  disabled={savingPrefs}
                  className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition text-sm shadow-sm shadow-primary-500/30 disabled:opacity-60"
                >
                  {savingPrefs ? <><div className="animate-spin h-4 w-4 border-2 border-white border-b-transparent rounded-full" />Saving…</> : <><Save size={15} /> Save Appearance</>}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      </FadeIn>

      {/* Toast */}
      {toast.show && (
        <div className={`fixed bottom-6 right-6 z-[100] flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl text-white text-sm font-medium ${toast.type === 'error' ? 'bg-red-600' : 'bg-gray-900'}`}>
          {toast.type === 'error' ? <AlertCircle size={16} className="flex-shrink-0" /> : <CheckCircle size={16} className="text-green-400 flex-shrink-0" />}
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default Settings;
