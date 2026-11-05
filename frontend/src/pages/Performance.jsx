import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import {
  TrendingUp, BookOpen, Clock, Award, Edit2, X,
  CheckCircle, Plus, Trash2, Users, AlertCircle, Download
} from 'lucide-react';
import api from '../api/config';
import { exportPerformancePDF } from '../utils/exportPDF';
import { FadeIn, FadeInGroup, ScaleIn } from '../utils/animations';

// ── helpers ──────────────────────────────────────────────────────────────────
const grade = (pct) => {
  if (pct >= 85) return { label: 'Excellent', cls: 'bg-green-100 text-green-700' };
  if (pct >= 70) return { label: 'Good',      cls: 'bg-amber-100 text-amber-700' };
  return              { label: 'Needs Work',  cls: 'bg-red-100 text-red-700' };
};

const StatCard = ({ title, value, icon, bg }) => (
  <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm flex items-center gap-5 hover:shadow-md transition-all">
    <div className={`w-14 h-14 ${bg} rounded-xl flex items-center justify-center flex-shrink-0`}>{icon}</div>
    <div>
      <p className="text-gray-500 text-sm font-medium mb-0.5">{title}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  </div>
);

// ─── default subjects template ────────────────────────────────────────────────
const DEFAULT_SUBJECTS = [
  { subject: 'Mathematics',    marks_obtained: 0, total_marks: 100, attendance_percent: 0 },
  { subject: 'Physics',        marks_obtained: 0, total_marks: 100, attendance_percent: 0 },
  { subject: 'Chemistry',      marks_obtained: 0, total_marks: 100, attendance_percent: 0 },
  { subject: 'Computer Science', marks_obtained: 0, total_marks: 100, attendance_percent: 0 },
  { subject: 'English',        marks_obtained: 0, total_marks: 100, attendance_percent: 0 },
];

// ─── Performance page ─────────────────────────────────────────────────────────
const Performance = () => {
  const { user, role } = useOutletContext();

  // For student: own data. For admin/mentor: list of all + selected student
  const [data, setData]             = useState(null);
  const [loading, setLoading]       = useState(true);
  const [allStudents, setAllStudents] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState('');

  // Marks entry modal (admin/mentor)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalStudent, setModalStudent] = useState(null); // { email, name }
  const [subjects, setSubjects]     = useState(DEFAULT_SUBJECTS);
  const [saving, setSaving]         = useState(false);
  const [toast, setToast]           = useState({ show: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3500);
  };

  // ── fetch logic ─────────────────────────────────────────────────────────────
  const fetchStudentPerf = async (email) => {
    setLoading(true);
    try {
      const res = await api.get(`/performance/student?email=${email}`);
      const raw = res.data;
      // Normalise to same shape regardless of mock vs real
      const subjects = raw.subjects || [];
      const total_obtained = raw.total_marks_obtained ?? subjects.reduce((a, s) => a + s.marks_obtained, 0);
      const total_possible = raw.total_overall_marks  ?? subjects.reduce((a, s) => a + s.total_marks, 0);
      const avg_score      = raw.average_score_percent ?? (total_possible ? +(total_obtained / total_possible * 100).toFixed(1) : 0);
      const avg_att        = raw.overall_attendance_percent ?? (subjects.length ? +(subjects.reduce((a, s) => a + s.attendance_percent, 0) / subjects.length).toFixed(1) : 0);
      setData({
        ...raw,
        total_marks_obtained: total_obtained,
        total_overall_marks:  total_possible,
        average_score_percent: avg_score,
        overall_attendance_percent: avg_att,
        is_mock: raw.is_mock ?? false,
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (role === 'student') {
      fetchStudentPerf(user.email);
    } else {
      // admin/mentor: load student list
      api.get(`/users`).then(res => {
        const students = res.data.filter(u => u.role === 'student');
        setAllStudents(students);
        if (students.length > 0) {
          setSelectedEmail(students[0].email);
          fetchStudentPerf(students[0].email);
        } else {
          setLoading(false);
        }
      }).catch(() => setLoading(false));
    }
  }, []);

  const handleStudentChange = (email) => {
    setSelectedEmail(email);
    fetchStudentPerf(email);
  };

  // ── open marks modal ─────────────────────────────────────────────────────────
  const openModal = (studentEmail, studentName) => {
    setModalStudent({ email: studentEmail, name: studentName });
    // Prefill from current data if available
    const existingSubjects = data?.subjects?.length
      ? data.subjects.map(s => ({ ...s }))
      : DEFAULT_SUBJECTS.map(s => ({ ...s }));
    setSubjects(existingSubjects);
    setIsModalOpen(true);
  };

  const handleSubjectChange = (idx, field, value) => {
    setSubjects(prev => prev.map((s, i) => i === idx ? { ...s, [field]: field === 'subject' ? value : Number(value) } : s));
  };

  const addSubject = () => setSubjects(prev => [...prev, { subject: '', marks_obtained: 0, total_marks: 100, attendance_percent: 0 }]);
  const removeSubject = (idx) => setSubjects(prev => prev.filter((_, i) => i !== idx));

  const handleSave = async () => {
    if (!modalStudent) return;
    if (subjects.some(s => !s.subject.trim())) { showToast('All subjects need a name.', 'error'); return; }
    setSaving(true);
    try {
      await api.post(
        `/performance/student?updated_by=${encodeURIComponent(user.email)}`,
        { student_email: modalStudent.email, student_name: modalStudent.name, subjects, timeline: data?.timeline || [] }
      );
      setIsModalOpen(false);
      fetchStudentPerf(modalStudent.email);
      showToast('Marks saved successfully!');
    } catch {
      showToast('Failed to save marks.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // ── render ───────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
      </div>
    );
  }

  // Admin/mentor with no students registered yet
  if ((role === 'admin' || role === 'mentor') && allStudents.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-sm">
        <Users size={40} className="text-gray-300 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-gray-700">No students registered yet</h3>
        <p className="text-gray-400 text-sm mt-1">Students will appear here once they sign up.</p>
      </div>
    );
  }

  if (!data) return null;

  const currentStudentName = role === 'student'
    ? user.name
    : allStudents.find(s => s.email === selectedEmail)?.name || selectedEmail;

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <FadeIn>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Performance Analysis</h1>
          <p className="text-gray-500 mt-1 text-sm">
            {role === 'student' ? 'Your academic progress and insights' : `Viewing: ${currentStudentName}`}
          </p>
        </div>

        {/* Admin/Mentor controls */}
        {(role === 'admin' || role === 'mentor') && (
          <div className="flex items-center gap-3">
            <select
              value={selectedEmail}
              onChange={e => handleStudentChange(e.target.value)}
              className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-white font-medium"
            >
              {allStudents.map(s => (
                <option key={s.id} value={s.email}>{s.name}</option>
              ))}
            </select>
            <button
              onClick={() => openModal(selectedEmail, currentStudentName)}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition text-sm font-semibold shadow-sm shadow-primary-500/30"
            >
              <Edit2 size={15} /> Enter Marks
            </button>
            {data && (
              <button
                onClick={() => exportPerformancePDF(data, currentStudentName, selectedEmail)}
                className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 hover:border-primary-300 hover:text-primary-600 transition text-sm font-semibold"
              >
                <Download size={15} /> Export PDF
              </button>
            )}
          </div>
        )}

        {/* Student export button */}
        {role === 'student' && data && (
          <button
            onClick={() => exportPerformancePDF(data, user.name, user.email)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 hover:border-primary-300 hover:text-primary-600 transition text-sm font-semibold"
          >
            <Download size={15} /> Export PDF
          </button>
        )}
      </div>

      {/* Mock data banner */}
      {data.is_mock && (
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-700">
          <AlertCircle size={16} className="flex-shrink-0" />
          Showing sample data. {role !== 'student' ? 'Click "Enter Marks" to add real marks for this student.' : 'Your marks will appear here once your mentor enters them.'}
        </div>
      )}

      {/* Stat cards */}
      </FadeIn>
      <FadeIn delay={100}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatCard title="Total Marks"       value={`${data.total_marks_obtained} / ${data.total_overall_marks}`} icon={<Award size={24} className="text-primary-600" />}  bg="bg-primary-50" />
        <StatCard title="Average Score"     value={`${data.average_score_percent}%`}   icon={<TrendingUp size={24} className="text-green-600" />}  bg="bg-green-50" />
        <StatCard title="Avg Attendance"    value={`${data.overall_attendance_percent}%`} icon={<Clock size={24} className="text-amber-600" />}    bg="bg-amber-50" />
      </div>
      </FadeIn>

      {/* Charts */}
      <FadeIn delay={180}>
      {data.timeline?.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Timeline */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-5">Score Over Time</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.timeline} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#64748b' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b' }} domain={[0, 100]} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '16px' }} />
                  <Line type="monotone" name="Avg Score (%)" dataKey="average_score" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Subject bar */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-5">Subject-wise Marks</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.subjects} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="subject" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b' }} domain={[0, 100]} />
                  <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '16px' }} />
                  <Bar name="Marks" dataKey="marks_obtained" fill="#8b5cf6" radius={[6, 6, 0, 0]} barSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
      </FadeIn>

      {/* Subject details table */}
      <FadeIn delay={220}>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Subject Performance Details</h3>
          {data.updated_by && (
            <span className="text-xs text-gray-400 flex items-center gap-1">
              <CheckCircle size={12} className="text-green-500" />
              Updated by {data.updated_by} · {new Date(data.updated_at).toLocaleDateString()}
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50">
                {['Subject', 'Marks', 'Total', 'Attendance', 'Status'].map(h => (
                  <th key={h} className="py-3 px-6 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-100">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {data.subjects.map((item, idx) => {
                const pct = item.total_marks ? (item.marks_obtained / item.total_marks) * 100 : 0;
                const g = grade(pct);
                return (
                  <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                          <BookOpen size={15} className="text-indigo-600" />
                        </div>
                        <span className="font-medium text-gray-900">{item.subject}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6 font-bold text-gray-800">{item.marks_obtained}</td>
                    <td className="py-4 px-6 text-gray-500">{item.total_marks}</td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <div className="w-20 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-primary-500 rounded-full" style={{ width: `${item.attendance_percent}%` }} />
                        </div>
                        <span className="text-sm text-gray-600 font-medium">{item.attendance_percent}%</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${g.cls}`}>{g.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      </FadeIn>

      {/* ── Marks Entry Modal (admin/mentor) ─────────────────────────────── */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl my-6">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="font-bold text-gray-900 flex items-center gap-2 text-lg">
                <Edit2 size={17} className="text-primary-600" />
                Enter Marks — {modalStudent?.name}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-3 max-h-[60vh] overflow-y-auto">
              {subjects.map((s, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-gray-50 rounded-xl p-3">
                  <div className="col-span-4">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">Subject</label>
                    <input
                      type="text"
                      value={s.subject}
                      onChange={e => handleSubjectChange(idx, 'subject', e.target.value)}
                      placeholder="e.g. Maths"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">Marks</label>
                    <input
                      type="number" min="0" max={s.total_marks}
                      value={s.marks_obtained}
                      onChange={e => handleSubjectChange(idx, 'marks_obtained', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">Total</label>
                    <input
                      type="number" min="1"
                      value={s.total_marks}
                      onChange={e => handleSubjectChange(idx, 'total_marks', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-white"
                    />
                  </div>
                  <div className="col-span-3">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">Attendance %</label>
                    <input
                      type="number" min="0" max="100"
                      value={s.attendance_percent}
                      onChange={e => handleSubjectChange(idx, 'attendance_percent', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-white"
                    />
                  </div>
                  <div className="col-span-1 flex justify-end pt-4">
                    <button onClick={() => removeSubject(idx)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}

              <button
                onClick={addSubject}
                className="w-full py-2 border-2 border-dashed border-gray-200 hover:border-primary-400 text-gray-400 hover:text-primary-600 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2"
              >
                <Plus size={15} /> Add Subject
              </button>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
              <button onClick={() => setIsModalOpen(false)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-medium rounded-xl hover:bg-gray-200 transition text-sm">
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 py-2.5 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition text-sm shadow-sm shadow-primary-500/30 disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {saving
                  ? <><div className="animate-spin h-4 w-4 border-2 border-white border-b-transparent rounded-full" /> Saving...</>
                  : <><CheckCircle size={15} /> Save Marks</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast.show && (
        <div className={`fixed bottom-6 right-6 z-[100] flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl text-white text-sm font-medium ${toast.type === 'error' ? 'bg-red-600' : 'bg-gray-900'}`}>
          <CheckCircle size={16} className="text-green-400 flex-shrink-0" />
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default Performance;
