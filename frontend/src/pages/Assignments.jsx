import React, { useState, useEffect, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  ClipboardList, Plus, X, Edit2, Trash2, Send, CheckCircle2,
  Clock, AlertCircle, ChevronDown, ChevronUp, BookOpen,
  Award, Users, FileText, Eye, Star, Calendar, Loader2, Download
} from 'lucide-react';
import api from '../api/config';
import { exportAssignmentsPDF } from '../utils/exportPDF';
import { FadeIn, FadeInGroup, ScaleIn } from '../utils/animations';

// ── helpers ──────────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  submitted: { label: 'Submitted',  cls: 'bg-blue-100 text-blue-700 border-blue-200' },
  graded:    { label: 'Graded',     cls: 'bg-green-100 text-green-700 border-green-200' },
  late:      { label: 'Late',       cls: 'bg-orange-100 text-orange-700 border-orange-200' },
  pending:   { label: 'Pending',    cls: 'bg-gray-100 text-gray-500 border-gray-200' },
};

const isDue = (dateStr) => dateStr < new Date().toISOString().slice(0, 10);

const Badge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
};

const Toast = ({ show, message, type }) =>
  show ? (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl text-sm font-semibold transition-all
      ${type === 'error' ? 'bg-red-600 text-white' : 'bg-green-600 text-white'}`}>
      {type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
      {message}
    </div>
  ) : null;

// ── API helpers ───────────────────────────────────────────────────────────────
const fetchAssignments  = (email) => api.get(`/assignments?viewer_email=${email}`).then(r => r.data);
const createAssignment  = (data, email) => api.post(`/assignments?creator_email=${email}`, data).then(r => r.data);
const updateAssignment  = (id, data) => api.put(`/assignments/${id}`, data).then(r => r.data);
const deleteAssignment  = (id) => api.delete(`/assignments/${id}`).then(r => r.data);
const submitAssignment  = (id, data, email) => api.post(`/assignments/${id}/submit?student_email=${email}`, data).then(r => r.data);
const getSubmissions    = (id) => api.get(`/assignments/${id}/submissions`).then(r => r.data);
const gradeSubmission   = (subId, data) => api.put(`/assignments/submissions/${subId}/grade`, data).then(r => r.data);

// ── empty form state ──────────────────────────────────────────────────────────
const EMPTY_FORM = { title: '', description: '', course: '', due_date: '', total_marks: 100 };

// ════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ════════════════════════════════════════════════════════════════
const Assignments = () => {
  const { user, role } = useOutletContext();

  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [toast, setToast]             = useState({ show: false, message: '', type: 'success' });

  // Create / Edit modal
  const [showForm, setShowForm]   = useState(false);
  const [editTarget, setEditTarget] = useState(null); // null = create mode
  const [form, setForm]           = useState(EMPTY_FORM);
  const [saving, setSaving]       = useState(false);

  // Submissions panel (mentor/admin)
  const [viewSubs, setViewSubs]   = useState(null);  // assignment object
  const [subs, setSubs]           = useState([]);
  const [subsLoading, setSubsLoading] = useState(false);

  // Grade modal
  const [gradeTarget, setGradeTarget] = useState(null); // submission object
  const [gradeForm, setGradeForm] = useState({ marks_awarded: 0, feedback: '' });
  const [grading, setGrading]     = useState(false);

  // Submit modal (student)
  const [submitTarget, setSubmitTarget] = useState(null); // assignment object
  const [submitForm, setSubmitForm] = useState({ notes: '' });
  const [submitting, setSubmitting] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3500);
  };

  // ── load data ─────────────────────────────────────────────────
  const loadAssignments = async () => {
    try {
      const data = await fetchAssignments(user.email);
      setAssignments(data);
    } catch {
      showToast('Failed to load assignments', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAssignments(); }, []);

  // ── Create / Edit assignment ───────────────────────────────────
  const openCreate = () => {
    setEditTarget(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (a) => {
    setEditTarget(a);
    setForm({ title: a.title, description: a.description, course: a.course, due_date: a.due_date, total_marks: a.total_marks });
    setShowForm(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.due_date) {
      showToast('Title and due date are required.', 'error'); return;
    }
    setSaving(true);
    try {
      if (editTarget) {
        const updated = await updateAssignment(editTarget.id, form);
        setAssignments(prev => prev.map(a => a.id === updated.id ? updated : a));
        showToast('Assignment updated!');
      } else {
        const created = await createAssignment(form, user.email);
        setAssignments(prev => [created, ...prev]);
        showToast('Assignment created!');
      }
      setShowForm(false);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to save assignment.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this assignment?')) return;
    try {
      await deleteAssignment(id);
      setAssignments(prev => prev.filter(a => a.id !== id));
      showToast('Assignment deleted.');
    } catch {
      showToast('Failed to delete.', 'error');
    }
  };

  // ── View submissions (mentor/admin) ───────────────────────────
  const openSubmissions = async (a) => {
    setViewSubs(a);
    setSubsLoading(true);
    try {
      const data = await getSubmissions(a.id);
      setSubs(data);
    } catch {
      showToast('Failed to load submissions.', 'error');
    } finally {
      setSubsLoading(false);
    }
  };

  // ── Grade submission ──────────────────────────────────────────
  const openGrade = (sub) => {
    setGradeTarget(sub);
    setGradeForm({ marks_awarded: sub.marks_awarded ?? 0, feedback: sub.feedback ?? '' });
  };

  const handleGrade = async (e) => {
    e.preventDefault();
    if (gradeForm.marks_awarded < 0) { showToast('Marks cannot be negative.', 'error'); return; }
    setGrading(true);
    try {
      const updated = await gradeSubmission(gradeTarget.id, gradeForm);
      setSubs(prev => prev.map(s => s.id === updated.id ? updated : s));
      setGradeTarget(null);
      showToast(`Graded: ${updated.marks_awarded} marks`);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to grade.', 'error');
    } finally {
      setGrading(false);
    }
  };

  // ── Student submit ────────────────────────────────────────────
  const openSubmit = (a) => {
    setSubmitTarget(a);
    setSubmitForm({ notes: a.my_submission?.notes || '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const result = await submitAssignment(submitTarget.id, submitForm, user.email);
      setAssignments(prev => prev.map(a =>
        a.id === submitTarget.id ? { ...a, my_submission: result } : a
      ));
      setSubmitTarget(null);
      showToast(result.status === 'late' ? 'Submitted (late)!' : 'Submitted successfully!');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Submission failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // ── stats (header) ────────────────────────────────────────────
  const totalAssignments  = assignments.length;
  const pendingForStudent = assignments.filter(a => !a.my_submission).length;
  const gradedForStudent  = assignments.filter(a => a.my_submission?.status === 'graded').length;
  const totalSubs         = assignments.reduce((acc, a) => acc + (a.total_submissions || 0), 0);

  const statCards = role === 'student' ? [
    { label: 'Total',     value: totalAssignments,                                                   icon: <ClipboardList size={20} className="text-indigo-600" />, bg: 'bg-indigo-50' },
    { label: 'Pending',   value: pendingForStudent,                                                   icon: <Clock size={20} className="text-amber-600" />,          bg: 'bg-amber-50'  },
    { label: 'Submitted', value: assignments.filter(a => a.my_submission).length,                     icon: <Send size={20} className="text-blue-600" />,            bg: 'bg-blue-50'   },
    { label: 'Graded',    value: gradedForStudent,                                                    icon: <Award size={20} className="text-green-600" />,          bg: 'bg-green-50'  },
  ] : [
    { label: 'Assignments',  value: totalAssignments,                                                 icon: <ClipboardList size={20} className="text-indigo-600" />, bg: 'bg-indigo-50' },
    { label: 'Submissions',  value: totalSubs,                                                        icon: <FileText size={20} className="text-blue-600" />,        bg: 'bg-blue-50'   },
    { label: 'Graded',       value: assignments.reduce((a, x) => a + (x.graded_submissions || 0), 0), icon: <CheckCircle2 size={20} className="text-green-600" />,  bg: 'bg-green-50'  },
    { label: 'Overdue',      value: assignments.filter(a => isDue(a.due_date)).length,                icon: <AlertCircle size={20} className="text-red-500" />,      bg: 'bg-red-50'    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="animate-spin text-primary-600" size={36} />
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Assignments</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {role === 'student'
              ? `${pendingForStudent} pending · ${gradedForStudent} graded`
              : `${totalAssignments} total · ${totalSubs} submissions`}
          </p>
        </div>
        {(role === 'mentor' || role === 'admin') && (
          <button
            onClick={openCreate}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-all"
          >
            <Plus size={16} /> New Assignment
          </button>
        )}
        {assignments.length > 0 && (
          <button
            onClick={() => exportAssignmentsPDF(assignments, user.name, role)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-50 hover:border-primary-300 hover:text-primary-600 transition-all"
          >
            <Download size={15} /> Export PDF
          </button>
        )}
      </div>

      {/* ── Stats row ───────────────────────────────────────────── */}
      </FadeIn>
      <FadeIn delay={100}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {statCards.map((s, i) => (
          <div key={i} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center gap-4">
            <div className={`w-10 h-10 ${s.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>{s.icon}</div>
            <div>
              <p className="text-xl font-extrabold text-gray-900">{s.value}</p>
              <p className="text-xs text-gray-500 font-medium">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Assignment Cards ─────────────────────────────────────── */}
      </FadeIn>
      <FadeIn delay={160}>
      {assignments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
          <ClipboardList size={40} className="text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No assignments yet</p>
          {(role === 'mentor' || role === 'admin') && (
            <button onClick={openCreate} className="mt-4 px-5 py-2 bg-primary-600 text-white text-sm font-semibold rounded-xl hover:bg-primary-700 transition-all">
              Create First Assignment
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {assignments.map(a => {
            const overdue = isDue(a.due_date);
            const sub = a.my_submission;
            return (
              <div key={a.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all overflow-hidden">
                {/* colour strip */}
                <div className={`h-1 ${overdue && !sub ? 'bg-red-400' : sub?.status === 'graded' ? 'bg-green-400' : 'bg-primary-500'}`} />
                <div className="p-5">
                  {/* Title row */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        {a.course && (
                          <span className="text-[10px] font-bold bg-indigo-50 text-indigo-600 border border-indigo-100 px-2 py-0.5 rounded-full">
                            {a.course}
                          </span>
                        )}
                        {overdue && !sub && <Badge status="pending" />}
                        {sub && <Badge status={sub.status} />}
                      </div>
                      <h3 className="font-bold text-gray-900 leading-snug">{a.title}</h3>
                    </div>
                    {/* Actions for mentor/admin */}
                    {(role === 'mentor' || role === 'admin') && (
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button onClick={() => openEdit(a)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-primary-600 transition-colors">
                          <Edit2 size={14} />
                        </button>
                        <button onClick={() => handleDelete(a.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  <p className="text-sm text-gray-500 line-clamp-2 mb-4">{a.description}</p>

                  {/* Meta row */}
                  <div className="flex items-center gap-4 text-xs text-gray-400 mb-4 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Calendar size={12} />
                      Due: <span className={`font-semibold ml-0.5 ${overdue ? 'text-red-500' : 'text-gray-600'}`}>{a.due_date}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Star size={12} />
                      <span className="font-semibold text-gray-600">{a.total_marks} marks</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <BookOpen size={12} />
                      <span className="text-gray-500">by {a.created_by}</span>
                    </span>
                  </div>

                  {/* Bottom action area */}
                  {role === 'student' ? (
                    sub?.status === 'graded' ? (
                      /* Show grade result */
                      <div className="bg-green-50 border border-green-100 rounded-xl p-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-green-700">Grade Received</span>
                          <span className="text-base font-extrabold text-green-700">
                            {sub.marks_awarded} / {a.total_marks}
                          </span>
                        </div>
                        {sub.feedback && <p className="text-xs text-gray-600 italic">"{sub.feedback}"</p>}
                      </div>
                    ) : sub ? (
                      /* Already submitted */
                      <div className="flex items-center justify-between bg-blue-50 border border-blue-100 rounded-xl px-4 py-2.5">
                        <div className="flex items-center gap-2 text-blue-700">
                          <CheckCircle2 size={14} />
                          <span className="text-xs font-semibold">Submitted</span>
                          {sub.status === 'late' && <span className="text-[10px] text-orange-600 font-bold">(late)</span>}
                        </div>
                        <button
                          onClick={() => openSubmit(a)}
                          className="text-xs text-blue-600 font-semibold hover:underline"
                        >
                          Re-submit
                        </button>
                      </div>
                    ) : (
                      /* Not submitted yet */
                      <button
                        onClick={() => openSubmit(a)}
                        className={`w-full py-2.5 text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2
                          ${overdue
                            ? 'bg-orange-50 border border-orange-200 text-orange-700 hover:bg-orange-100'
                            : 'bg-primary-600 hover:bg-primary-700 text-white shadow-sm'}`}
                      >
                        <Send size={14} />
                        {overdue ? 'Submit Late' : 'Submit Assignment'}
                      </button>
                    )
                  ) : (
                    /* Mentor/Admin: submissions view */
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Users size={12} /> {a.total_submissions} submitted
                        </span>
                        <span className="flex items-center gap-1">
                          <CheckCircle2 size={12} className="text-green-500" /> {a.graded_submissions} graded
                        </span>
                      </div>
                      <button
                        onClick={() => openSubmissions(a)}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-lg transition-colors"
                      >
                        <Eye size={13} /> View Submissions
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          MODAL: Create / Edit Assignment
      ════════════════════════════════════════════════════ */}
      </FadeIn>
      {showForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <h2 className="text-lg font-bold text-gray-900">
                {editTarget ? 'Edit Assignment' : 'New Assignment'}
              </h2>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-xl hover:bg-gray-100 text-gray-400">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
              {/* Title */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Title *</label>
                <input
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Midterm Assignment"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50"
                  required
                />
              </div>
              {/* Description */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description *</label>
                <textarea
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Describe what students need to do..."
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50 resize-none"
                  required
                />
              </div>
              {/* Course & Due date */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Course / Subject</label>
                  <input
                    value={form.course}
                    onChange={e => setForm(f => ({ ...f, course: e.target.value }))}
                    placeholder="e.g. Data Structures"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Due Date *</label>
                  <input
                    type="date"
                    value={form.due_date}
                    onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50"
                    required
                  />
                </div>
              </div>
              {/* Total marks */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Total Marks</label>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={form.total_marks}
                  onChange={e => setForm(f => ({ ...f, total_marks: Number(e.target.value) }))}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50"
                />
              </div>
              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {saving ? <Loader2 size={15} className="animate-spin" /> : null}
                  {editTarget ? 'Save Changes' : 'Create Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          PANEL: View Submissions (mentor/admin)
      ════════════════════════════════════════════════════ */}
      {viewSubs && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col">
            {/* Header */}
            <div className="flex items-start justify-between px-6 py-5 border-b border-gray-100 flex-shrink-0">
              <div>
                <h2 className="text-lg font-bold text-gray-900">{viewSubs.title}</h2>
                <p className="text-sm text-gray-500 mt-0.5">
                  {subs.length} submission{subs.length !== 1 ? 's' : ''} · {viewSubs.total_marks} marks
                </p>
              </div>
              <button onClick={() => setViewSubs(null)} className="p-2 rounded-xl hover:bg-gray-100 text-gray-400 mt-0.5">
                <X size={18} />
              </button>
            </div>
            {/* Submissions list */}
            <div className="overflow-y-auto flex-1 px-6 py-4 space-y-3">
              {subsLoading ? (
                <div className="flex justify-center py-12"><Loader2 className="animate-spin text-primary-600" size={28} /></div>
              ) : subs.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <FileText size={32} className="mx-auto mb-2 opacity-50" />
                  <p className="text-sm font-medium">No submissions yet</p>
                </div>
              ) : subs.map(s => (
                <div key={s.id} className="flex items-start gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-sm flex-shrink-0">
                    {(s.student_name || '?').charAt(0).toUpperCase()}
                  </div>
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-gray-900">{s.student_name}</span>
                      <Badge status={s.status} />
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">{s.submitted_at}</p>
                    {s.notes && <p className="text-xs text-gray-600 mt-1 line-clamp-2 italic">"{s.notes}"</p>}
                    {s.status === 'graded' && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-sm font-extrabold text-green-600">{s.marks_awarded}/{viewSubs.total_marks}</span>
                        {s.feedback && <span className="text-xs text-gray-500 italic truncate">· {s.feedback}</span>}
                      </div>
                    )}
                  </div>
                  {/* Grade button */}
                  <button
                    onClick={() => openGrade(s)}
                    className={`flex-shrink-0 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all
                      ${s.status === 'graded'
                        ? 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100'
                        : 'bg-primary-600 text-white hover:bg-primary-700 shadow-sm'}`}
                  >
                    {s.status === 'graded' ? 'Re-grade' : 'Grade'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          MODAL: Grade Submission
      ════════════════════════════════════════════════════ */}
      {gradeTarget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div>
                <h2 className="text-base font-bold text-gray-900">Grade Submission</h2>
                <p className="text-xs text-gray-500 mt-0.5">{gradeTarget.student_name}</p>
              </div>
              <button onClick={() => setGradeTarget(null)} className="p-2 rounded-xl hover:bg-gray-100 text-gray-400">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleGrade} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Marks Awarded <span className="text-gray-400 font-normal">(out of {viewSubs?.total_marks})</span>
                </label>
                <input
                  type="number"
                  min={0}
                  max={viewSubs?.total_marks || 100}
                  value={gradeForm.marks_awarded}
                  onChange={e => setGradeForm(f => ({ ...f, marks_awarded: Number(e.target.value) }))}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Feedback <span className="text-gray-400 font-normal">(optional)</span></label>
                <textarea
                  value={gradeForm.feedback}
                  onChange={e => setGradeForm(f => ({ ...f, feedback: e.target.value }))}
                  placeholder="Write feedback for the student..."
                  rows={3}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50 resize-none"
                />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setGradeTarget(null)}
                  className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-all">
                  Cancel
                </button>
                <button type="submit" disabled={grading}
                  className="flex-1 py-2.5 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60">
                  {grading ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                  Save Grade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          MODAL: Student Submit Assignment
      ════════════════════════════════════════════════════ */}
      {submitTarget && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div>
                <h2 className="text-base font-bold text-gray-900">Submit Assignment</h2>
                <p className="text-xs text-gray-500 mt-0.5 truncate max-w-[220px]">{submitTarget.title}</p>
              </div>
              <button onClick={() => setSubmitTarget(null)} className="p-2 rounded-xl hover:bg-gray-100 text-gray-400">
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {isDue(submitTarget.due_date) && (
                <div className="flex items-start gap-2.5 p-3 bg-orange-50 border border-orange-100 rounded-xl text-xs text-orange-700 font-medium">
                  <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
                  Due date has passed. This will be marked as a late submission.
                </div>
              )}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Notes / Comments</label>
                <textarea
                  value={submitForm.notes}
                  onChange={e => setSubmitForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Add any notes for your mentor..."
                  rows={4}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50 resize-none"
                />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setSubmitTarget(null)}
                  className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-all">
                  Cancel
                </button>
                <button type="submit" disabled={submitting}
                  className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60">
                  {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Assignments;
