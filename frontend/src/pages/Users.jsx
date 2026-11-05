import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Search, Plus, Edit2, Trash2, X, ShieldAlert,
  Users as UsersIcon, GraduationCap, BookOpen, Shield,
  CheckCircle2, AlertCircle, Loader2, Eye, EyeOff,
  Mail, User, Lock, ChevronDown
} from 'lucide-react';
import api from '../api/config';
import { FadeIn, FadeInGroup, ScaleIn } from '../utils/animations';

// ── constants ─────────────────────────────────────────────────
const ROLE_CFG = {
  admin:   { label: 'Admin',   cls: 'bg-purple-100 text-purple-700 border-purple-200', dot: 'bg-purple-500', icon: <Shield size={12} /> },
  mentor:  { label: 'Mentor',  cls: 'bg-blue-100 text-blue-700 border-blue-200',       dot: 'bg-blue-500',   icon: <BookOpen size={12} /> },
  student: { label: 'Student', cls: 'bg-green-100 text-green-700 border-green-200',    dot: 'bg-green-500',  icon: <GraduationCap size={12} /> },
};

const DEMO_IDS = new Set(['admin-001', 'mentor-001', 'student-001']);

const getInitials = (name = '') =>
  name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?';

const AVATAR_COLORS = {
  admin:   'from-violet-500 to-purple-600',
  mentor:  'from-blue-500 to-indigo-600',
  student: 'from-emerald-500 to-teal-600',
};

const Toast = ({ show, message, type }) =>
  show ? (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl text-sm font-semibold
      ${type === 'error' ? 'bg-red-600 text-white' : 'bg-green-600 text-white'}`}>
      {type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
      {message}
    </div>
  ) : null;

const EMPTY_FORM = { name: '', email: '', role: 'student', status: 'Active', password: '' };

// ════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ════════════════════════════════════════════════════════════════
const Users = () => {
  const { role } = useOutletContext();

  const [users, setUsers]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [toast, setToast]         = useState({ show: false, message: '', type: 'success' });

  // Modal
  const [showForm, setShowForm]   = useState(false);
  const [editUser, setEditUser]   = useState(null);
  const [form, setForm]           = useState(EMPTY_FORM);
  const [saving, setSaving]       = useState(false);
  const [showPw, setShowPw]       = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3500);
  };

  // ── load ──────────────────────────────────────────────────────
  const load = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data);
    } catch {
      showToast('Failed to load users.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // ── filter ────────────────────────────────────────────────────
  const filtered = users.filter(u => {
    const q = search.toLowerCase();
    const matchSearch = u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    const matchRole   = roleFilter === 'All' || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  // ── stats ─────────────────────────────────────────────────────
  const stats = {
    total:    users.length,
    students: users.filter(u => u.role === 'student').length,
    mentors:  users.filter(u => u.role === 'mentor').length,
    admins:   users.filter(u => u.role === 'admin').length,
  };

  // ── open forms ────────────────────────────────────────────────
  const openCreate = () => {
    setEditUser(null);
    setForm(EMPTY_FORM);
    setShowPw(false);
    setShowForm(true);
  };

  const openEdit = (u) => {
    setEditUser(u);
    setForm({ name: u.name, email: u.email, role: u.role, status: u.status || 'Active', password: '' });
    setShowPw(false);
    setShowForm(true);
  };

  // ── save ──────────────────────────────────────────────────────
  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim())  { showToast('Name is required.', 'error'); return; }
    if (!form.email.trim()) { showToast('Email is required.', 'error'); return; }
    if (!editUser && !form.password) { showToast('Password is required for new users.', 'error'); return; }
    if (form.password && form.password.length < 6) { showToast('Password must be at least 6 characters.', 'error'); return; }

    setSaving(true);
    try {
      if (editUser) {
        const payload = { name: form.name, email: form.email, role: form.role };
        if (form.password) payload.password = form.password;
        await api.put(`/users/${editUser.id}`, payload);
        showToast('User updated!');
      } else {
        await api.post('/users', form);
        showToast('User created!');
      }
      await load();
      setShowForm(false);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to save user.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // ── delete ────────────────────────────────────────────────────
  const handleDelete = async (u) => {
    if (DEMO_IDS.has(u.id)) { showToast('Demo accounts cannot be deleted.', 'error'); return; }
    if (!window.confirm(`Delete user "${u.name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/users/${u.id}`);
      setUsers(prev => prev.filter(x => x.id !== u.id));
      showToast(`${u.name} deleted.`);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to delete.', 'error');
    }
  };

  // ── access guard ──────────────────────────────────────────────
  if (role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-center">
        <ShieldAlert size={56} className="text-red-300 mb-4" />
        <h2 className="text-xl font-bold text-gray-800">Access Denied</h2>
        <p className="text-gray-400 mt-2 text-sm">Only admins can manage users.</p>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════
  // RENDER
  // ════════════════════════════════════════════════════════════════
  return (
    <div className="space-y-6">
      <Toast {...toast} />

      {/* ── Header ──────────────────────────────────────────────── */}
      <FadeIn>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-500 mt-0.5 text-sm">{filtered.length} of {users.length} users shown</p>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-all">
          <Plus size={16} /> Add User
        </button>
      </div>

      {/* ── Stat Cards ──────────────────────────────────────────── */}
      </FadeIn>
      <FadeIn delay={100}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Users', value: stats.total,    icon: <UsersIcon size={20} className="text-indigo-600" />,   bg: 'bg-indigo-50',  filter: 'All'     },
          { label: 'Students',    value: stats.students,  icon: <GraduationCap size={20} className="text-green-600" />, bg: 'bg-green-50',   filter: 'student' },
          { label: 'Mentors',     value: stats.mentors,   icon: <BookOpen size={20} className="text-blue-600" />,       bg: 'bg-blue-50',    filter: 'mentor'  },
          { label: 'Admins',      value: stats.admins,    icon: <Shield size={20} className="text-purple-600" />,       bg: 'bg-purple-50',  filter: 'admin'   },
        ].map(s => (
          <button key={s.label} onClick={() => setRoleFilter(s.filter === roleFilter ? 'All' : s.filter)}
            className={`bg-white rounded-2xl p-4 border transition-all flex items-center gap-3 hover:shadow-md text-left
              ${roleFilter === s.filter ? 'border-primary-300 ring-2 ring-primary-500/20' : 'border-gray-100 shadow-sm'}`}>
            <div className={`w-10 h-10 ${s.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>{s.icon}</div>
            <div>
              <p className="text-xl font-extrabold text-gray-900">{s.value}</p>
              <p className="text-xs text-gray-500 font-medium">{s.label}</p>
            </div>
          </button>
        ))}
      </div>

      {/* ── Search + Role Filter ─────────────────────────────────── */}
      </FadeIn>
      <FadeIn delay={150}>
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-white" />
          {search && (
            <button onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X size={14} />
            </button>
          )}
        </div>

        {/* Role filter dropdown */}
        <div className="relative">
          <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}
            className="appearance-none pl-4 pr-9 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-white font-medium text-gray-700 cursor-pointer">
            <option value="All">All Roles</option>
            <option value="admin">Admin</option>
            <option value="mentor">Mentor</option>
            <option value="student">Student</option>
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {/* ── Users Table ─────────────────────────────────────────── */}
      </FadeIn>
      <FadeIn delay={200}>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="animate-spin text-primary-600" size={28} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <UsersIcon size={36} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">No users found</p>
            <p className="text-gray-400 text-sm mt-1">Try adjusting your search or filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-50">
              <thead>
                <tr className="bg-gray-50/70">
                  <th className="px-5 py-3 text-left text-[11px] font-bold text-gray-400 uppercase tracking-wider">User</th>
                  <th className="px-5 py-3 text-left text-[11px] font-bold text-gray-400 uppercase tracking-wider">Email</th>
                  <th className="px-5 py-3 text-left text-[11px] font-bold text-gray-400 uppercase tracking-wider">Role</th>
                  <th className="px-5 py-3 text-left text-[11px] font-bold text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="px-5 py-3 text-right text-[11px] font-bold text-gray-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(u => {
                  const rcfg    = ROLE_CFG[u.role] || ROLE_CFG.student;
                  const isDemo  = DEMO_IDS.has(u.id);
                  return (
                    <tr key={u.id} className="hover:bg-gray-50/50 transition-colors group">
                      {/* Name + avatar */}
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${AVATAR_COLORS[u.role] || AVATAR_COLORS.student} flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}>
                            {getInitials(u.name)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-900">{u.name}</p>
                            {isDemo && (
                              <span className="text-[9px] font-bold bg-amber-50 text-amber-600 border border-amber-100 px-1.5 py-0.5 rounded-full">
                                Demo
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <p className="text-sm text-gray-500">{u.email}</p>
                      </td>

                      {/* Role badge */}
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full border capitalize ${rcfg.cls}`}>
                          {rcfg.icon}{rcfg.label}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full border
                          ${(u.status || 'Active') === 'Active'
                            ? 'bg-green-50 text-green-700 border-green-100'
                            : 'bg-gray-100 text-gray-500 border-gray-200'}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${(u.status || 'Active') === 'Active' ? 'bg-green-500' : 'bg-gray-400'}`} />
                          {u.status || 'Active'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => openEdit(u)}
                            className="p-1.5 rounded-lg hover:bg-primary-50 text-gray-400 hover:text-primary-600 transition-colors"
                            title="Edit user">
                            <Edit2 size={14} />
                          </button>
                          <button onClick={() => handleDelete(u)}
                            disabled={isDemo}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                            title={isDemo ? 'Demo accounts cannot be deleted' : 'Delete user'}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer: total count */}
        {!loading && filtered.length > 0 && (
          <div className="px-5 py-3 border-t border-gray-50 flex items-center justify-between">
            <p className="text-xs text-gray-400">
              Showing {filtered.length} of {users.length} users
              {roleFilter !== 'All' && ` · filtered by "${roleFilter}"`}
            </p>
            {(search || roleFilter !== 'All') && (
              <button onClick={() => { setSearch(''); setRoleFilter('All'); }}
                className="text-xs text-primary-600 font-semibold hover:underline">
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* ════════════════════════════════════════════════════
          MODAL: Create / Edit User
      ════════════════════════════════════════════════════ */}
      </FadeIn>
      {showForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">
                {editUser ? 'Edit User' : 'Add New User'}
              </h2>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-xl hover:bg-gray-100 text-gray-400">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Full Name *</label>
                <div className="relative">
                  <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Jane Doe" required
                    className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50" />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email Address *</label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="e.g. jane@smartedu.com" type="email" required
                    className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50" />
                </div>
              </div>

              {/* Role + Status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Role</label>
                  <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50">
                    <option value="student">Student</option>
                    <option value="mentor">Mentor</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Status</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50">
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Password
                  {editUser && <span className="text-gray-400 font-normal ml-1">(leave blank to keep current)</span>}
                  {!editUser && <span className="text-red-500 ml-1">*</span>}
                </label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={form.password}
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                    required={!editUser}
                    placeholder={editUser ? 'Enter new password to change' : 'Min. 6 characters'}
                    className="w-full pl-9 pr-11 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50"
                  />
                  <button type="button" onClick={() => setShowPw(s => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)}
                  className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-all">
                  Cancel
                </button>
                <button type="submit" disabled={saving}
                  className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm">
                  {saving ? <Loader2 size={14} className="animate-spin" /> : null}
                  {editUser ? 'Save Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
