import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  CalendarDays, CheckCircle2, XCircle, Clock3, Plus,
  Search, Filter, Trash2, X, ChevronDown, Users, AlertCircle, Download
} from 'lucide-react';
import api from '../api/config';
import { exportAttendancePDF } from '../utils/exportPDF';
import { FadeIn, FadeInGroup, ScaleIn } from '../utils/animations';

const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Computer Science', 'English'];
const STATUSES = ['Present', 'Absent', 'Late'];

const STATUS_STYLE = {
  Present: { bg: 'bg-green-50 text-green-700 border-green-200',  dot: 'bg-green-500',  Icon: CheckCircle2 },
  Absent:  { bg: 'bg-red-50 text-red-600 border-red-200',        dot: 'bg-red-500',    Icon: XCircle },
  Late:    { bg: 'bg-amber-50 text-amber-600 border-amber-200',  dot: 'bg-amber-400',  Icon: Clock3 },
};

const today = () => new Date().toISOString().split('T')[0];

const Attendance = () => {
  const { user, role } = useOutletContext();

  const [records, setRecords]         = useState([]);
  const [summary, setSummary]         = useState([]);
  const [students, setStudents]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [filterDate, setFilterDate]   = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterStudent, setFilterStudent] = useState('');
  const [search, setSearch]           = useState('');
  const [toast, setToast]             = useState({ show: false, message: '', type: 'success' });

  // Mark attendance modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({
    student_email: '', student_name: '', date: today(),
    subject: SUBJECTS[0], status: 'Present',
  });
  const [saving, setSaving] = useState(false);

  const showToast = (msg, type = 'success') => {
    setToast({ show: true, message: msg, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3500);
  };

  // ── fetch ──────────────────────────────────────────────────────────────────
  const fetchAll = async () => {
    setLoading(true);
    try {
      if (role === 'student') {
        const [recs, sum] = await Promise.all([
          api.get(`/attendance?student_email=${user.email}`),
          api.get(`/attendance/summary?student_email=${user.email}`),
        ]);
        setRecords(recs.data);
        setSummary(sum.data);
      } else {
        const [recs, usersRes] = await Promise.all([
          api.get(`/attendance`),
          api.get(`/users`),
        ]);
        setRecords(recs.data);
        setStudents(usersRes.data.filter(u => u.role === 'student'));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  // ── mark attendance ─────────────────────────────────────────────────────────
  const openModal = () => {
    const firstStudent = students[0];
    setForm({
      student_email: firstStudent?.email || '',
      student_name:  firstStudent?.name  || '',
      date:    today(),
      subject: SUBJECTS[0],
      status:  'Present',
    });
    setIsModalOpen(true);
  };

  const handleStudentSelect = (email) => {
    const s = students.find(u => u.email === email);
    setForm(f => ({ ...f, student_email: email, student_name: s?.name || '' }));
  };

  const handleMark = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/attendance`, { ...form, marked_by: user.email });
      await fetchAll();
      setIsModalOpen(false);
      showToast('Attendance marked!');
    } catch {
      showToast('Failed to mark attendance.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;
    try {
      await api.delete(`/attendance/${id}`);
      setRecords(prev => prev.filter(r => r.id !== id));
      showToast('Record deleted.');
    } catch {
      showToast('Failed to delete.', 'error');
    }
  };

  const handleStatusToggle = async (rec) => {
    const cycle = { Present: 'Absent', Absent: 'Late', Late: 'Present' };
    const newStatus = cycle[rec.status];
    try {
      await api.put(`/attendance/${rec.id}`, { status: newStatus });
      setRecords(prev => prev.map(r => r.id === rec.id ? { ...r, status: newStatus } : r));
    } catch {
      showToast('Failed to update.', 'error');
    }
  };

  // ── filter ──────────────────────────────────────────────────────────────────
  const filtered = records.filter(r => {
    const matchDate    = !filterDate    || r.date    === filterDate;
    const matchSubject = !filterSubject || r.subject === filterSubject;
    const matchStudent = !filterStudent || r.student_email === filterStudent;
    const matchSearch  = !search        || r.student_name.toLowerCase().includes(search.toLowerCase()) || r.subject.toLowerCase().includes(search.toLowerCase());
    return matchDate && matchSubject && matchStudent && matchSearch;
  });

  // ── summary stats ───────────────────────────────────────────────────────────
  const totalPresent  = records.filter(r => r.status === 'Present').length;
  const totalAbsent   = records.filter(r => r.status === 'Absent').length;
  const totalLate     = records.filter(r => r.status === 'Late').length;
  const attendancePct = records.length
    ? Math.round(((totalPresent + totalLate * 0.5) / records.length) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <FadeIn>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Attendance Tracker</h1>
          <p className="text-gray-500 mt-1 text-sm">
            {role === 'student' ? 'Your attendance overview' : 'Mark and manage student attendance'}
          </p>
        </div>
        {(role === 'admin' || role === 'mentor') && (
          <button
            onClick={openModal}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition font-semibold text-sm shadow-sm shadow-primary-500/30"
          >
            <Plus size={16} /> Mark Attendance
          </button>
        )}
        {records.length > 0 && (
          <button
            onClick={() => exportAttendancePDF(records, summary, user.name, user.email)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 hover:border-primary-300 hover:text-primary-600 transition font-semibold text-sm"
          >
            <Download size={15} /> Export PDF
          </button>
        )}
      </div>

      {/* Stat cards */}
      </FadeIn>
      <FadeIn delay={100}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Present',    value: role === 'student' ? records.filter(r=>r.status==='Present').length : totalPresent,  cls: 'bg-green-50',  text: 'text-green-600',  Icon: CheckCircle2 },
          { label: 'Absent',     value: role === 'student' ? records.filter(r=>r.status==='Absent').length  : totalAbsent,   cls: 'bg-red-50',    text: 'text-red-500',    Icon: XCircle },
          { label: 'Late',       value: role === 'student' ? records.filter(r=>r.status==='Late').length    : totalLate,     cls: 'bg-amber-50',  text: 'text-amber-600',  Icon: Clock3 },
          { label: 'Rate',       value: `${attendancePct}%`,                                                                 cls: 'bg-primary-50',text: 'text-primary-600',Icon: CalendarDays },
        ].map(({ label, value, cls, text, Icon }) => (
          <div key={label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center gap-4">
            <div className={`w-11 h-11 ${cls} rounded-xl flex items-center justify-center flex-shrink-0`}>
              <Icon size={20} className={text} />
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{label}</p>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Student summary (student view) */}
      {role === 'student' && summary.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h3 className="font-bold text-gray-900 mb-4">Subject-wise Attendance</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {summary.map(s => {
              const color = s.percent >= 75 ? 'bg-green-500' : s.percent >= 50 ? 'bg-amber-400' : 'bg-red-500';
              return (
                <div key={s.subject} className="bg-gray-50 rounded-xl p-4">
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-sm font-semibold text-gray-800 truncate">{s.subject}</p>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full text-white ${color}`}>{s.percent}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${color}`} style={{ width: `${s.percent}%` }} />
                  </div>
                  <div className="flex gap-3 mt-2 text-[11px] text-gray-400">
                    <span>✅ {s.present}</span>
                    <span>❌ {s.absent}</span>
                    <span>⏳ {s.late}</span>
                  </div>
                </div>
              );
            })}
          </div>
          {summary.some(s => s.percent < 75) && (
            <div className="mt-4 flex items-center gap-2 bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-sm text-red-600">
              <AlertCircle size={15} className="flex-shrink-0" />
              Your attendance in some subjects is below 75%. Please attend more classes.
            </div>
          )}
        </div>
      )}

      {/* Filters (admin/mentor) */}
      {(role === 'admin' || role === 'mentor') && (
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Search student or subject…" value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-white" />
          </div>
          <select value={filterStudent} onChange={e => setFilterStudent(e.target.value)}
            className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none bg-white focus:ring-2 focus:ring-primary-500/20">
            <option value="">All Students</option>
            {students.map(s => <option key={s.id} value={s.email}>{s.name}</option>)}
          </select>
          <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)}
            className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none bg-white focus:ring-2 focus:ring-primary-500/20">
            <option value="">All Subjects</option>
            {SUBJECTS.map(s => <option key={s}>{s}</option>)}
          </select>
          <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)}
            className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none bg-white focus:ring-2 focus:ring-primary-500/20" />
          {(filterDate || filterSubject || filterStudent || search) && (
            <button onClick={() => { setFilterDate(''); setFilterSubject(''); setFilterStudent(''); setSearch(''); }}
              className="px-3 py-2 bg-gray-100 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-200 transition flex items-center gap-1">
              <X size={13} /> Clear
            </button>
          )}
        </div>
      )}

      {/* Records table */}
      </FadeIn>
      <FadeIn delay={180}>
      {loading ? (
        <div className="flex justify-center items-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-sm">
          <CalendarDays size={40} className="text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-gray-700">No attendance records found</h3>
          <p className="text-gray-400 text-sm mt-1">
            {role === 'student' ? 'Your attendance will appear here once marked by your mentor.' : 'Click "Mark Attendance" to start.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  {(role !== 'student' ? ['Student', 'Subject', 'Date', 'Status', 'Marked By', ''] : ['Subject', 'Date', 'Status']).map(h => (
                    <th key={h} className="py-3 px-5 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(rec => {
                  const st = STATUS_STYLE[rec.status] || STATUS_STYLE.Present;
                  const StatusIcon = st.Icon;
                  return (
                    <tr key={rec.id} className="hover:bg-gray-50/50 transition-colors group">
                      {role !== 'student' && (
                        <td className="py-3 px-5">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center text-xs font-bold">
                              {rec.student_name.charAt(0)}
                            </div>
                            <span className="text-sm font-medium text-gray-800">{rec.student_name}</span>
                          </div>
                        </td>
                      )}
                      <td className="py-3 px-5 text-sm text-gray-700 font-medium">{rec.subject}</td>
                      <td className="py-3 px-5 text-sm text-gray-500">{new Date(rec.date).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' })}</td>
                      <td className="py-3 px-5">
                        <button
                          onClick={() => (role !== 'student') && handleStatusToggle(rec)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold transition-all ${st.bg} ${role !== 'student' ? 'hover:opacity-75 cursor-pointer' : 'cursor-default'}`}
                          title={role !== 'student' ? 'Click to cycle status' : ''}
                        >
                          <StatusIcon size={12} /> {rec.status}
                        </button>
                      </td>
                      {role !== 'student' && (
                        <>
                          <td className="py-3 px-5 text-xs text-gray-400">{rec.marked_by}</td>
                          <td className="py-3 px-5">
                            <button onClick={() => handleDelete(rec.id)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg">
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Mark Attendance Modal */}
      </FadeIn>
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="font-bold text-gray-900 flex items-center gap-2">
                <CalendarDays size={17} className="text-primary-600" /> Mark Attendance
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleMark} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Student</label>
                <select value={form.student_email} onChange={e => handleStudentSelect(e.target.value)} required
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-white">
                  <option value="">Select student…</option>
                  {students.map(s => <option key={s.id} value={s.email}>{s.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Subject</label>
                  <select value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-white">
                    {SUBJECTS.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Date</label>
                  <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Status</label>
                <div className="flex gap-3">
                  {STATUSES.map(s => {
                    const st = STATUS_STYLE[s];
                    return (
                      <button key={s} type="button" onClick={() => setForm(f => ({ ...f, status: s }))}
                        className={`flex-1 py-2.5 rounded-xl border text-sm font-semibold transition-all flex items-center justify-center gap-2 ${form.status === s ? st.bg + ' ring-2 ring-offset-1 ' + st.bg.replace('bg-', 'ring-').replace('-50', '-300') : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
                        <st.Icon size={14} /> {s}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-medium rounded-xl hover:bg-gray-200 transition text-sm">Cancel</button>
                <button type="submit" disabled={saving}
                  className="flex-1 py-2.5 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition text-sm shadow-sm shadow-primary-500/30 disabled:opacity-60 flex items-center justify-center gap-2">
                  {saving ? <><div className="animate-spin h-4 w-4 border-2 border-white border-b-transparent rounded-full" />Saving…</> : <><CheckCircle2 size={15} />Mark</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast.show && (
        <div className={`fixed bottom-6 right-6 z-[100] flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl text-white text-sm font-medium ${toast.type === 'error' ? 'bg-red-600' : 'bg-gray-900'}`}>
          <CheckCircle2 size={16} className="text-green-400 flex-shrink-0" />
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default Attendance;
