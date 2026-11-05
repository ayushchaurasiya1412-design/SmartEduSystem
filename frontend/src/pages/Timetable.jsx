import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Calendar, Plus, X, Edit2, Trash2, Clock, BookOpen,
  MapPin, User, Loader2, CheckCircle2, AlertCircle, ChevronLeft, ChevronRight, Download
} from 'lucide-react';
import api from '../api/config';
import { exportTimetablePDF } from '../utils/exportPDF';
import { FadeIn, FadeInGroup, ScaleIn } from '../utils/animations';

// ── constants ────────────────────────────────────────────────────────────────
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAY_SHORT = { Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun' };

const COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444',
  '#8b5cf6', '#06b6d4', '#6366f1', '#ec4899',
  '#14b8a6', '#f97316',
];

const EMPTY_FORM = {
  day: 'Monday', start_time: '09:00', end_time: '10:00',
  subject: '', instructor: '', room: '', color: '#3b82f6',
};

// ── helpers ──────────────────────────────────────────────────────────────────
const to12 = (t) => {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12  = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
};

const durationMins = (s, e) => {
  const [sh, sm] = s.split(':').map(Number);
  const [eh, em] = e.split(':').map(Number);
  return (eh * 60 + em) - (sh * 60 + sm);
};

const Toast = ({ show, message, type }) =>
  show ? (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl text-sm font-semibold
      ${type === 'error' ? 'bg-red-600 text-white' : 'bg-green-600 text-white'}`}>
      {type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
      {message}
    </div>
  ) : null;

// ════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ════════════════════════════════════════════════════════════════
const Timetable = () => {
  const { user, role } = useOutletContext();

  const [week, setWeek]         = useState({});   // { Monday: [...], ... }
  const [loading, setLoading]   = useState(true);
  const [toast, setToast]       = useState({ show: false, message: '', type: 'success' });
  const [activeDay, setActiveDay] = useState(() => {
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    return DAYS.includes(today) ? today : 'Monday';
  });

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [editEntry, setEditEntry] = useState(null);
  const [form, setForm]         = useState(EMPTY_FORM);
  const [saving, setSaving]     = useState(false);

  // View mode: 'week' (desktop grid) or 'day' (mobile single day)
  const [viewMode, setViewMode] = useState('week');

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000);
  };

  // ── load ──────────────────────────────────────────────────────
  const load = async () => {
    try {
      const res = await api.get('/timetable?grouped=true');
      setWeek(res.data);
    } catch {
      showToast('Failed to load timetable', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // ── today highlight ───────────────────────────────────────────
  const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  // ── total classes this week ───────────────────────────────────
  const totalClasses = Object.values(week).reduce((a, arr) => a + arr.length, 0);
  const todayClasses = (week[todayName] || []).length;

  // ── open create form ──────────────────────────────────────────
  const openCreate = (day = activeDay) => {
    setEditEntry(null);
    setForm({ ...EMPTY_FORM, day });
    setShowForm(true);
  };

  const openEdit = (entry) => {
    setEditEntry(entry);
    setForm({
      day: entry.day, start_time: entry.start_time, end_time: entry.end_time,
      subject: entry.subject, instructor: entry.instructor,
      room: entry.room, color: entry.color,
    });
    setShowForm(true);
  };

  // ── save (create or update) ───────────────────────────────────
  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.subject.trim()) { showToast('Subject is required.', 'error'); return; }
    if (form.start_time >= form.end_time) { showToast('End time must be after start time.', 'error'); return; }

    setSaving(true);
    try {
      if (editEntry) {
        await api.put(`/timetable/${editEntry.id}`, form);
        showToast('Entry updated!');
      } else {
        await api.post(`/timetable?creator_email=${user.email}`, form);
        showToast('Entry added!');
      }
      setShowForm(false);
      load();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to save.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // ── delete ────────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm('Remove this class from the timetable?')) return;
    try {
      await api.delete(`/timetable/${id}`);
      showToast('Entry removed.');
      load();
    } catch {
      showToast('Failed to delete.', 'error');
    }
  };

  // ── day navigation (mobile) ───────────────────────────────────
  const prevDay = () => setActiveDay(d => DAYS[(DAYS.indexOf(d) - 1 + 7) % 7]);
  const nextDay = () => setActiveDay(d => DAYS[(DAYS.indexOf(d) + 1) % 7]);

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <Loader2 className="animate-spin text-primary-600" size={36} />
    </div>
  );

  // ════════════════════════════════════════════════════════════════
  // RENDER
  // ════════════════════════════════════════════════════════════════
  return (
    <div className="space-y-6">
      <Toast {...toast} />

      {/* ── Header ──────────────────────────────────────────────── */}
      <FadeIn>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Class Timetable</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {totalClasses} classes this week · {todayClasses} today
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* View toggle */}
          <div className="flex bg-gray-100 p-1 rounded-xl gap-1">
            {['week', 'day'].map(m => (
              <button key={m} onClick={() => setViewMode(m)}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all capitalize
                  ${viewMode === m ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
                {m}
              </button>
            ))}
          </div>
          {totalClasses > 0 && (
            <button
              onClick={() => exportTimetablePDF(week)}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-50 hover:border-primary-300 hover:text-primary-600 transition-all"
            >
              <Download size={15} /> Export PDF
            </button>
          )}
          {(role === 'admin' || role === 'mentor') && (
            <button onClick={() => openCreate(activeDay)}
              className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-all">
              <Plus size={16} /> Add Class
            </button>
          )}
        </div>
      </div>

      {/* ── Stat row ────────────────────────────────────────────── */}
      </FadeIn>
      <FadeIn delay={100}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Classes',   value: totalClasses,                              bg: 'bg-indigo-50', icon: <BookOpen size={18} className="text-indigo-600" /> },
          { label: "Today's Classes", value: todayClasses,                              bg: 'bg-blue-50',   icon: <Calendar size={18} className="text-blue-600" /> },
          { label: 'Active Days',     value: DAYS.filter(d => (week[d] || []).length > 0).length, bg: 'bg-green-50', icon: <CheckCircle2 size={18} className="text-green-600" /> },
          { label: 'Subjects',        value: [...new Set(Object.values(week).flat().map(e => e.subject))].length, bg: 'bg-amber-50', icon: <Clock size={18} className="text-amber-600" /> },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center gap-3">
            <div className={`w-9 h-9 ${s.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>{s.icon}</div>
            <div>
              <p className="text-xl font-extrabold text-gray-900">{s.value}</p>
              <p className="text-xs text-gray-500 font-medium">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ══════════════════════════════════════════════════════════
          WEEK VIEW — desktop grid  (all 7 days as columns)
      ══════════════════════════════════════════════════════════ */}
      </FadeIn>
      <FadeIn delay={160}>
      {viewMode === 'week' && (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 shadow-sm bg-white">
          <div className="min-w-[700px]">
            {/* Day header row */}
            <div className="grid grid-cols-7 border-b border-gray-100">
              {DAYS.map(day => (
                <div key={day}
                  className={`px-3 py-3 text-center border-r border-gray-100 last:border-r-0
                    ${day === todayName ? 'bg-primary-50' : ''}`}>
                  <p className={`text-[11px] font-bold uppercase tracking-wider
                    ${day === todayName ? 'text-primary-600' : 'text-gray-400'}`}>
                    {DAY_SHORT[day]}
                  </p>
                  {day === todayName && (
                    <span className="mt-0.5 inline-block w-1.5 h-1.5 bg-primary-500 rounded-full" />
                  )}
                </div>
              ))}
            </div>

            {/* Class slots */}
            <div className="grid grid-cols-7 min-h-[400px]">
              {DAYS.map(day => {
                const entries = (week[day] || []).slice().sort((a, b) => a.start_time.localeCompare(b.start_time));
                return (
                  <div key={day}
                    className={`border-r border-gray-100 last:border-r-0 p-2 space-y-2 min-h-[200px]
                      ${day === todayName ? 'bg-primary-50/30' : ''}`}>
                    {entries.map(entry => (
                      <ClassCard
                        key={entry.id}
                        entry={entry}
                        canEdit={role === 'admin' || role === 'mentor'}
                        onEdit={() => openEdit(entry)}
                        onDelete={() => handleDelete(entry.id)}
                        compact
                      />
                    ))}
                    {entries.length === 0 && (
                      <div className="flex items-center justify-center h-full py-6">
                        {(role === 'admin' || role === 'mentor') ? (
                          <button onClick={() => openCreate(day)}
                            className="p-2 rounded-xl border-2 border-dashed border-gray-200 text-gray-300 hover:border-primary-300 hover:text-primary-400 transition-all">
                            <Plus size={16} />
                          </button>
                        ) : (
                          <span className="text-[10px] text-gray-300 font-medium">Free</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          DAY VIEW — single day, full detail cards
      ══════════════════════════════════════════════════════════ */}
      {viewMode === 'day' && (
        <div className="space-y-4">
          {/* Day selector */}
          <div className="flex items-center gap-3">
            <button onClick={prevDay} className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 transition-all">
              <ChevronLeft size={18} className="text-gray-500" />
            </button>
            <div className="flex-1 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {DAYS.map(day => (
                <button key={day} onClick={() => setActiveDay(day)}
                  className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-all
                    ${activeDay === day
                      ? 'bg-primary-600 text-white shadow-sm'
                      : day === todayName
                        ? 'bg-primary-50 text-primary-600 border border-primary-200'
                        : 'bg-white text-gray-500 border border-gray-200 hover:border-primary-300'}`}>
                  {DAY_SHORT[day]}
                  {(week[day] || []).length > 0 && (
                    <span className={`ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full
                      ${activeDay === day ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'}`}>
                      {(week[day] || []).length}
                    </span>
                  )}
                </button>
              ))}
            </div>
            <button onClick={nextDay} className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 transition-all">
              <ChevronRight size={18} className="text-gray-500" />
            </button>
          </div>

          {/* Day header */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                {activeDay}
                {activeDay === todayName && (
                  <span className="ml-2 text-xs font-bold bg-primary-100 text-primary-600 px-2 py-0.5 rounded-full">Today</span>
                )}
              </h2>
              <p className="text-sm text-gray-400">{(week[activeDay] || []).length} class{(week[activeDay] || []).length !== 1 ? 'es' : ''} scheduled</p>
            </div>
            {(role === 'admin' || role === 'mentor') && (
              <button onClick={() => openCreate(activeDay)}
                className="flex items-center gap-1.5 px-4 py-2 bg-primary-50 hover:bg-primary-100 text-primary-700 text-sm font-semibold rounded-xl transition-all border border-primary-200">
                <Plus size={14} /> Add to {DAY_SHORT[activeDay]}
              </button>
            )}
          </div>

          {/* Class list for selected day */}
          {(week[activeDay] || []).length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-16 text-center">
              <Calendar size={40} className="text-gray-200 mx-auto mb-3" />
              <p className="text-gray-400 font-medium">No classes on {activeDay}</p>
              {(role === 'admin' || role === 'mentor') && (
                <button onClick={() => openCreate(activeDay)}
                  className="mt-4 px-5 py-2 bg-primary-600 text-white text-sm font-semibold rounded-xl hover:bg-primary-700 transition-all">
                  Schedule a Class
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {(week[activeDay] || [])
                .slice()
                .sort((a, b) => a.start_time.localeCompare(b.start_time))
                .map(entry => (
                  <ClassCard
                    key={entry.id}
                    entry={entry}
                    canEdit={role === 'admin' || role === 'mentor'}
                    onEdit={() => openEdit(entry)}
                    onDelete={() => handleDelete(entry.id)}
                    compact={false}
                  />
                ))}
            </div>
          )}
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          MODAL: Add / Edit Class
      ════════════════════════════════════════════════════ */}
      </FadeIn>
      {showForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 sticky top-0 bg-white rounded-t-3xl z-10">
              <h2 className="text-lg font-bold text-gray-900">{editEntry ? 'Edit Class' : 'Add Class'}</h2>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-xl hover:bg-gray-100 text-gray-400"><X size={18} /></button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {/* Day */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Day *</label>
                <div className="flex gap-1.5 flex-wrap">
                  {DAYS.map(d => (
                    <button key={d} type="button" onClick={() => setForm(f => ({ ...f, day: d }))}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all
                        ${form.day === d
                          ? 'bg-primary-600 text-white border-primary-600 shadow-sm'
                          : 'bg-white text-gray-500 border-gray-200 hover:border-primary-300'}`}>
                      {DAY_SHORT[d]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Subject *</label>
                <input value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                  placeholder="e.g. Data Structures" required
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50" />
              </div>

              {/* Time slots */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Start Time *</label>
                  <input type="time" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))} required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">End Time *</label>
                  <input type="time" value={form.end_time} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))} required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50" />
                </div>
              </div>
              {form.start_time && form.end_time && form.start_time < form.end_time && (
                <p className="text-xs text-gray-400">Duration: {durationMins(form.start_time, form.end_time)} minutes</p>
              )}

              {/* Instructor + Room */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Instructor</label>
                  <input value={form.instructor} onChange={e => setForm(f => ({ ...f, instructor: e.target.value }))}
                    placeholder="e.g. Dr. Smith"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Room / Lab</label>
                  <input value={form.room} onChange={e => setForm(f => ({ ...f, room: e.target.value }))}
                    placeholder="e.g. Lab A"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50" />
                </div>
              </div>

              {/* Color picker */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Card Color</label>
                <div className="flex gap-2 flex-wrap">
                  {COLORS.map(c => (
                    <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))}
                      style={{ backgroundColor: c }}
                      className={`w-7 h-7 rounded-full transition-all ${form.color === c ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : 'hover:scale-105'}`} />
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)}
                  className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-all">
                  Cancel
                </button>
                <button type="submit" disabled={saving}
                  className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60">
                  {saving ? <Loader2 size={14} className="animate-spin" /> : null}
                  {editEntry ? 'Save Changes' : 'Add Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ════════════════════════════════════════════════════════════════
// CLASS CARD SUB-COMPONENT
// ════════════════════════════════════════════════════════════════
const ClassCard = ({ entry, canEdit, onEdit, onDelete, compact }) => {
  const duration = durationMins(entry.start_time, entry.end_time);

  if (compact) {
    // Compact card for week-grid column
    return (
      <div
        className="rounded-xl p-2 text-white text-xs relative group"
        style={{ backgroundColor: entry.color + 'dd' }}
      >
        <p className="font-bold leading-tight truncate">{entry.subject}</p>
        <p className="opacity-80 text-[10px] mt-0.5">{to12(entry.start_time)}</p>
        {entry.room && <p className="opacity-70 text-[10px] truncate">{entry.room}</p>}
        {canEdit && (
          <div className="absolute top-1 right-1 hidden group-hover:flex gap-0.5">
            <button onClick={onEdit}
              className="p-0.5 rounded bg-white/20 hover:bg-white/40 transition-all">
              <Edit2 size={10} />
            </button>
            <button onClick={onDelete}
              className="p-0.5 rounded bg-white/20 hover:bg-red-500/60 transition-all">
              <Trash2 size={10} />
            </button>
          </div>
        )}
      </div>
    );
  }

  // Full card for day view
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-all">
      {/* Color accent bar */}
      <div className="h-1" style={{ backgroundColor: entry.color }} />
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex gap-3 flex-1 min-w-0">
            {/* Time column */}
            <div className="flex-shrink-0 text-center min-w-[56px]">
              <p className="text-sm font-bold text-gray-900">{to12(entry.start_time)}</p>
              <div className="my-1 w-0.5 h-3 mx-auto rounded-full" style={{ backgroundColor: entry.color + '80' }} />
              <p className="text-xs text-gray-400">{to12(entry.end_time)}</p>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-gray-900 leading-snug">{entry.subject}</h3>
              <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5">
                {entry.instructor && (
                  <span className="flex items-center gap-1 text-xs text-gray-500">
                    <User size={11} className="text-gray-400" />{entry.instructor}
                  </span>
                )}
                {entry.room && (
                  <span className="flex items-center gap-1 text-xs text-gray-500">
                    <MapPin size={11} className="text-gray-400" />{entry.room}
                  </span>
                )}
                <span className="flex items-center gap-1 text-xs text-gray-400">
                  <Clock size={11} />{duration} min
                </span>
              </div>
            </div>
          </div>

          {canEdit && (
            <div className="flex items-center gap-1 flex-shrink-0">
              <button onClick={onEdit}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-primary-600 transition-colors">
                <Edit2 size={14} />
              </button>
              <button onClick={onDelete}
                className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors">
                <Trash2 size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Timetable;
