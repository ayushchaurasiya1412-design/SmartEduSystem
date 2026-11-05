import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  IndianRupee, Plus, X, Edit2, Trash2, CheckCircle2,
  AlertCircle, Clock, CreditCard, Loader2, ChevronDown,
  ChevronUp, Receipt, TrendingUp, Users, Wallet, BadgeCheck, Download
} from 'lucide-react';
import api from '../api/config';
import { exportFeesPDF } from '../utils/exportPDF';
import { FadeIn, FadeInGroup, ScaleIn } from '../utils/animations';

// ── constants ────────────────────────────────────────────────────────────────
const FEE_TYPES    = ['Tuition', 'Hostel', 'Library', 'Exam', 'Other'];
const PAYMENT_MODES = ['Online', 'Cash', 'Cheque', 'DD'];

const STATUS_CFG = {
  Paid:    { cls: 'bg-green-100 text-green-700 border-green-200',   icon: <BadgeCheck size={12} /> },
  Partial: { cls: 'bg-blue-100 text-blue-700 border-blue-200',      icon: <CreditCard size={12} /> },
  Pending: { cls: 'bg-amber-100 text-amber-700 border-amber-200',   icon: <Clock size={12} /> },
  Overdue: { cls: 'bg-red-100 text-red-700 border-red-200',         icon: <AlertCircle size={12} /> },
};

const fmt = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CFG[status] || STATUS_CFG.Pending;
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${cfg.cls}`}>
      {cfg.icon}{status}
    </span>
  );
};

const Toast = ({ show, message, type }) =>
  show ? (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-xl text-sm font-semibold
      ${type === 'error' ? 'bg-red-600 text-white' : 'bg-green-600 text-white'}`}>
      {type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
      {message}
    </div>
  ) : null;

// ── empty forms ───────────────────────────────────────────────────────────────
const EMPTY_FEE = { student_email: '', title: '', description: '', amount: '', due_date: '', fee_type: 'Tuition', academic_year: '' };
const EMPTY_PAY = { amount_paid: '', payment_date: new Date().toISOString().slice(0, 10), payment_mode: 'Online', transaction_id: '', remarks: '' };

// ════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ════════════════════════════════════════════════════════════════
const Fees = () => {
  const { user, role } = useOutletContext();

  const [fees, setFees]           = useState([]);
  const [summary, setSummary]     = useState(null);
  const [loading, setLoading]     = useState(true);
  const [toast, setToast]         = useState({ show: false, message: '', type: 'success' });
  const [filterStatus, setFilterStatus] = useState('All');
  const [expandedId, setExpandedId] = useState(null);   // payment history accordion

  // Fee form (create / edit)
  const [showFeeForm, setShowFeeForm] = useState(false);
  const [editFee, setEditFee]         = useState(null);
  const [feeForm, setFeeForm]         = useState(EMPTY_FEE);
  const [savingFee, setSavingFee]     = useState(false);

  // Payment form
  const [payTarget, setPayTarget]   = useState(null);  // fee object
  const [payForm, setPayForm]       = useState(EMPTY_PAY);
  const [savingPay, setSavingPay]   = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3500);
  };

  // ── load ──────────────────────────────────────────────────────
  const load = async () => {
    try {
      const params = role === 'student' ? `?student_email=${user.email}` : '';
      const [feesRes, sumRes] = await Promise.allSettled([
        api.get(`/fees${params}`),
        api.get('/fees/summary'),
      ]);
      if (feesRes.status === 'fulfilled') setFees(feesRes.value.data || []);
      if (sumRes.status === 'fulfilled')  setSummary(sumRes.value.data);
    } catch {
      showToast('Failed to load fee data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // ── filtered list ─────────────────────────────────────────────
  const displayed = filterStatus === 'All' ? fees : fees.filter(f => f.status === filterStatus);

  // ── Create / Edit fee ─────────────────────────────────────────
  const openCreate = () => { setEditFee(null); setFeeForm(EMPTY_FEE); setShowFeeForm(true); };
  const openEdit   = (f) => {
    setEditFee(f);
    setFeeForm({ student_email: f.student_email, title: f.title, description: f.description, amount: f.amount, due_date: f.due_date, fee_type: f.fee_type, academic_year: f.academic_year });
    setShowFeeForm(true);
  };

  const handleFeeSubmit = async (e) => {
    e.preventDefault();
    if (!feeForm.title.trim() || !feeForm.amount || !feeForm.due_date) {
      showToast('Title, amount and due date are required.', 'error'); return;
    }
    setSavingFee(true);
    try {
      if (editFee) {
        const res = await api.put(`/fees/${editFee.id}`, {
          title: feeForm.title, description: feeForm.description,
          amount: Number(feeForm.amount), due_date: feeForm.due_date,
          fee_type: feeForm.fee_type, academic_year: feeForm.academic_year,
        });
        setFees(prev => prev.map(f => f.id === editFee.id ? res.data : f));
        showToast('Fee record updated!');
      } else {
        const res = await api.post(`/fees?creator_email=${user.email}`, {
          ...feeForm, amount: Number(feeForm.amount),
        });
        setFees(prev => [res.data, ...prev]);
        showToast('Fee record created!');
      }
      setShowFeeForm(false);
      load(); // refresh summary
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to save.', 'error');
    } finally {
      setSavingFee(false);
    }
  };

  const handleDeleteFee = async (id) => {
    if (!window.confirm('Delete this fee record and all its payments?')) return;
    try {
      await api.delete(`/fees/${id}`);
      setFees(prev => prev.filter(f => f.id !== id));
      showToast('Fee record deleted.');
      load();
    } catch { showToast('Failed to delete.', 'error'); }
  };

  // ── Record payment ────────────────────────────────────────────
  const openPay = (f) => { setPayTarget(f); setPayForm({ ...EMPTY_PAY, amount_paid: f.balance }); };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!payForm.amount_paid || Number(payForm.amount_paid) <= 0) {
      showToast('Enter a valid payment amount.', 'error'); return;
    }
    setSavingPay(true);
    try {
      const res = await api.post(
        `/fees/${payTarget.id}/pay?recorder_email=${user.email}`,
        { ...payForm, amount_paid: Number(payForm.amount_paid) }
      );
      setFees(prev => prev.map(f => f.id === payTarget.id ? res.data : f));
      setPayTarget(null);
      showToast('Payment recorded!');
      load();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Payment failed.', 'error');
    } finally {
      setSavingPay(false);
    }
  };

  const handleDeletePayment = async (payId, feeId) => {
    if (!window.confirm('Delete this payment?')) return;
    try {
      const res = await api.delete(`/fees/payments/${payId}`);
      setFees(prev => prev.map(f => f.id === feeId ? res.data : f));
      showToast('Payment deleted.');
      load();
    } catch { showToast('Failed to delete payment.', 'error'); }
  };

  // ── stat cards ────────────────────────────────────────────────
  const studentStats = [
    { label: 'Total Due',    value: fmt(fees.reduce((a, f) => a + f.amount, 0)),      bg: 'bg-indigo-50', icon: <IndianRupee size={20} className="text-indigo-600" /> },
    { label: 'Paid',         value: fmt(fees.reduce((a, f) => a + f.total_paid, 0)),  bg: 'bg-green-50',  icon: <BadgeCheck size={20} className="text-green-600" /> },
    { label: 'Balance',      value: fmt(fees.reduce((a, f) => a + (f.balance > 0 ? f.balance : 0), 0)), bg: 'bg-amber-50', icon: <Wallet size={20} className="text-amber-600" /> },
    { label: 'Overdue',      value: fees.filter(f => f.status === 'Overdue').length,   bg: 'bg-red-50',    icon: <AlertCircle size={20} className="text-red-500" /> },
  ];

  const adminStats = summary ? [
    { label: 'Total Due',    value: fmt(summary.total_due),        bg: 'bg-indigo-50', icon: <IndianRupee size={20} className="text-indigo-600" /> },
    { label: 'Collected',    value: fmt(summary.total_collected),  bg: 'bg-green-50',  icon: <TrendingUp size={20} className="text-green-600" /> },
    { label: 'Pending',      value: fmt(summary.total_pending),    bg: 'bg-amber-50',  icon: <Wallet size={20} className="text-amber-600" /> },
    { label: 'Overdue',      value: summary.overdue_count,         bg: 'bg-red-50',    icon: <AlertCircle size={20} className="text-red-500" /> },
  ] : [];

  const statCards = role === 'student' ? studentStats : adminStats;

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
          <h1 className="text-2xl font-bold text-gray-900">Fee Management</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {role === 'student' ? `${fees.length} fee record${fees.length !== 1 ? 's' : ''}` : `${fees.length} records · ${summary?.paid_count ?? 0} paid · ${summary?.overdue_count ?? 0} overdue`}
          </p>
        </div>
        {(role === 'admin' || role === 'mentor') && (
          <button onClick={openCreate} className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-all">
            <Plus size={16} /> Add Fee Record
          </button>
        )}
        {fees.length > 0 && (
          <button
            onClick={() => exportFeesPDF(displayed, user.name, user.email)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-50 hover:border-primary-300 hover:text-primary-600 transition-all"
          >
            <Download size={15} /> Export PDF
          </button>
        )}
      </div>

      {/* ── Stat Cards ──────────────────────────────────────────── */}
      </FadeIn>
      <FadeIn delay={100}>
      {statCards.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {statCards.map((s, i) => (
            <div key={i} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center gap-4">
              <div className={`w-10 h-10 ${s.bg} rounded-xl flex items-center justify-center flex-shrink-0`}>{s.icon}</div>
              <div>
                <p className="text-lg font-extrabold text-gray-900 leading-tight">{s.value}</p>
                <p className="text-xs text-gray-500 font-medium">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Filter tabs ──────────────────────────────────────────── */}
      </FadeIn>
      <FadeIn delay={150}>
      <div className="flex gap-2 flex-wrap">
        {['All', 'Pending', 'Partial', 'Paid', 'Overdue'].map(s => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`px-4 py-1.5 rounded-xl text-sm font-semibold border transition-all
              ${filterStatus === s
                ? 'bg-primary-600 text-white border-primary-600 shadow-sm'
                : 'bg-white text-gray-500 border-gray-200 hover:border-primary-300 hover:text-primary-600'}`}
          >
            {s}
            {s !== 'All' && (
              <span className="ml-1.5 text-[10px] opacity-75">
                ({fees.filter(f => f.status === s).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Fee Records List ─────────────────────────────────────── */}
      </FadeIn>
      <FadeIn delay={200}>
      {displayed.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-16 text-center shadow-sm">
          <IndianRupee size={40} className="text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No fee records found</p>
          {(role === 'admin' || role === 'mentor') && (
            <button onClick={openCreate} className="mt-4 px-5 py-2 bg-primary-600 text-white text-sm font-semibold rounded-xl hover:bg-primary-700 transition-all">
              Create First Record
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {displayed.map(f => {
            const pct = f.amount > 0 ? Math.min(100, Math.round((f.total_paid / f.amount) * 100)) : 0;
            const isExpanded = expandedId === f.id;

            return (
              <div key={f.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                {/* progress strip */}
                <div className="h-1 bg-gray-100">
                  <div
                    className={`h-full transition-all duration-700 ${f.status === 'Paid' ? 'bg-green-500' : f.status === 'Overdue' ? 'bg-red-400' : 'bg-primary-500'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="p-5">
                  {/* Top row */}
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-[10px] font-bold bg-indigo-50 text-indigo-600 border border-indigo-100 px-2 py-0.5 rounded-full">
                          {f.fee_type}
                        </span>
                        {f.academic_year && (
                          <span className="text-[10px] font-semibold text-gray-400">{f.academic_year}</span>
                        )}
                        <StatusBadge status={f.status} />
                      </div>
                      <h3 className="font-bold text-gray-900">{f.title}</h3>
                      {(role === 'admin' || role === 'mentor') && (
                        <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                          <Users size={10} /> {f.student_name} · {f.student_email}
                        </p>
                      )}
                    </div>
                    {/* Actions */}
                    {(role === 'admin' || role === 'mentor') && (
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button onClick={() => openEdit(f)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-primary-600 transition-colors">
                          <Edit2 size={14} />
                        </button>
                        <button onClick={() => handleDeleteFee(f.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Amount row */}
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className="text-center bg-gray-50 rounded-xl py-2.5 px-3">
                      <p className="text-xs text-gray-400 font-medium mb-0.5">Total Due</p>
                      <p className="text-base font-extrabold text-gray-900">{fmt(f.amount)}</p>
                    </div>
                    <div className="text-center bg-green-50 rounded-xl py-2.5 px-3">
                      <p className="text-xs text-gray-400 font-medium mb-0.5">Paid</p>
                      <p className="text-base font-extrabold text-green-700">{fmt(f.total_paid)}</p>
                    </div>
                    <div className={`text-center rounded-xl py-2.5 px-3 ${f.balance > 0 ? 'bg-amber-50' : 'bg-green-50'}`}>
                      <p className="text-xs text-gray-400 font-medium mb-0.5">Balance</p>
                      <p className={`text-base font-extrabold ${f.balance > 0 ? 'text-amber-700' : 'text-green-700'}`}>{fmt(Math.max(0, f.balance))}</p>
                    </div>
                  </div>

                  {/* Progress bar + due date */}
                  <div className="mb-4">
                    <div className="flex justify-between text-xs text-gray-400 mb-1.5">
                      <span>{pct}% paid</span>
                      <span className={f.status === 'Overdue' ? 'text-red-500 font-semibold' : ''}>
                        Due: {f.due_date}
                      </span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${f.status === 'Paid' ? 'bg-green-500' : f.status === 'Overdue' ? 'bg-red-400' : 'bg-primary-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Bottom actions */}
                  <div className="flex items-center justify-between gap-3">
                    {/* Payment history toggle */}
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : f.id)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-primary-600 transition-colors"
                    >
                      <Receipt size={13} />
                      {f.payments.length} payment{f.payments.length !== 1 ? 's' : ''}
                      {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>

                    {/* Pay button */}
                    {f.status !== 'Paid' && (role === 'admin' || role === 'mentor') && (
                      <button
                        onClick={() => openPay(f)}
                        className="flex items-center gap-1.5 px-4 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg transition-all shadow-sm"
                      >
                        <CreditCard size={13} /> Record Payment
                      </button>
                    )}
                  </div>

                  {/* Payment history accordion */}
                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
                      {f.payments.length === 0 ? (
                        <p className="text-xs text-gray-400 text-center py-3">No payments recorded yet.</p>
                      ) : f.payments.map(p => (
                        <div key={p.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                          <div className="w-8 h-8 bg-green-100 text-green-600 rounded-lg flex items-center justify-center flex-shrink-0">
                            <CreditCard size={14} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold text-green-700">{fmt(p.amount_paid)}</span>
                              <span className="text-[10px] font-semibold bg-white border border-gray-200 text-gray-500 px-2 py-0.5 rounded-full">
                                {p.payment_mode}
                              </span>
                              {p.transaction_id && (
                                <span className="text-[10px] text-gray-400 font-mono">{p.transaction_id}</span>
                              )}
                            </div>
                            <p className="text-xs text-gray-400 mt-0.5">
                              {p.payment_date}{p.recorded_by ? ` · by ${p.recorded_by}` : ''}{p.remarks ? ` · ${p.remarks}` : ''}
                            </p>
                          </div>
                          {(role === 'admin' || role === 'mentor') && (
                            <button onClick={() => handleDeletePayment(p.id, f.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors flex-shrink-0">
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          MODAL: Create / Edit Fee Record
      ════════════════════════════════════════════════════ */}
      </FadeIn>
      {showFeeForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 sticky top-0 bg-white rounded-t-3xl z-10">
              <h2 className="text-lg font-bold text-gray-900">{editFee ? 'Edit Fee Record' : 'New Fee Record'}</h2>
              <button onClick={() => setShowFeeForm(false)} className="p-2 rounded-xl hover:bg-gray-100 text-gray-400"><X size={18} /></button>
            </div>
            <form onSubmit={handleFeeSubmit} className="p-6 space-y-4">
              {/* Student email — only for create */}
              {!editFee && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Student Email *</label>
                  <input value={feeForm.student_email} onChange={e => setFeeForm(f => ({ ...f, student_email: e.target.value }))}
                    placeholder="student@example.com" type="email" required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50" />
                </div>
              )}
              {/* Title */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Title *</label>
                <input value={feeForm.title} onChange={e => setFeeForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Semester 1 Tuition Fee" required
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50" />
              </div>
              {/* Amount + Due Date */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Amount (₹) *</label>
                  <input value={feeForm.amount} onChange={e => setFeeForm(f => ({ ...f, amount: e.target.value }))}
                    type="number" min={1} required placeholder="45000"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Due Date *</label>
                  <input value={feeForm.due_date} onChange={e => setFeeForm(f => ({ ...f, due_date: e.target.value }))}
                    type="date" required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50" />
                </div>
              </div>
              {/* Fee Type + Academic Year */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Fee Type</label>
                  <select value={feeForm.fee_type} onChange={e => setFeeForm(f => ({ ...f, fee_type: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50">
                    {FEE_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Academic Year</label>
                  <input value={feeForm.academic_year} onChange={e => setFeeForm(f => ({ ...f, academic_year: e.target.value }))}
                    placeholder="2026-27"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50" />
                </div>
              </div>
              {/* Description */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description</label>
                <textarea value={feeForm.description} onChange={e => setFeeForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Optional notes..." rows={2}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50 resize-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowFeeForm(false)}
                  className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-all">Cancel</button>
                <button type="submit" disabled={savingFee}
                  className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60">
                  {savingFee ? <Loader2 size={14} className="animate-spin" /> : null}
                  {editFee ? 'Save Changes' : 'Create Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          MODAL: Record Payment
      ════════════════════════════════════════════════════ */}
      {payTarget && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div>
                <h2 className="text-base font-bold text-gray-900">Record Payment</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {payTarget.student_name} · Balance: <span className="font-bold text-amber-600">{fmt(payTarget.balance)}</span>
                </p>
              </div>
              <button onClick={() => setPayTarget(null)} className="p-2 rounded-xl hover:bg-gray-100 text-gray-400"><X size={16} /></button>
            </div>
            <form onSubmit={handlePaySubmit} className="p-6 space-y-4">
              {/* Amount */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Amount Paid (₹) *</label>
                <input value={payForm.amount_paid} onChange={e => setPayForm(f => ({ ...f, amount_paid: e.target.value }))}
                  type="number" min={1} max={payTarget.balance} required
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none bg-gray-50 text-lg font-bold" />
              </div>
              {/* Date + Mode */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Date *</label>
                  <input value={payForm.payment_date} onChange={e => setPayForm(f => ({ ...f, payment_date: e.target.value }))}
                    type="date" required
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none bg-gray-50" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Mode</label>
                  <select value={payForm.payment_mode} onChange={e => setPayForm(f => ({ ...f, payment_mode: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none bg-gray-50">
                    {PAYMENT_MODES.map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
              </div>
              {/* Transaction ID */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Transaction ID</label>
                <input value={payForm.transaction_id} onChange={e => setPayForm(f => ({ ...f, transaction_id: e.target.value }))}
                  placeholder="Optional ref/UTR number"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none bg-gray-50" />
              </div>
              {/* Remarks */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Remarks</label>
                <input value={payForm.remarks} onChange={e => setPayForm(f => ({ ...f, remarks: e.target.value }))}
                  placeholder="e.g. First instalment"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none bg-gray-50" />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setPayTarget(null)}
                  className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-all">Cancel</button>
                <button type="submit" disabled={savingPay}
                  className="flex-1 py-2.5 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60">
                  {savingPay ? <Loader2 size={14} className="animate-spin" /> : <CreditCard size={14} />}
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Fees;
