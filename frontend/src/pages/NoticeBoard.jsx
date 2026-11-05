import React, { useState, useEffect, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Plus, Edit2, Trash2, Paperclip, X, Calendar,
  FileText, ClipboardList, Search, Bell, Download,
  ExternalLink, Upload, CheckCircle2, AlertCircle,
  Loader2, Image, Tag
} from 'lucide-react';
import { getNotices, createNotice, updateNotice, deleteNotice } from '../api/notices';
import api from '../api/config';
import { FadeIn, FadeInGroup, ScaleIn } from '../utils/animations';

// ── constants ─────────────────────────────────────────────────
const CATEGORIES = ['All', 'General', 'Exam', 'Placement', 'Event', 'Holiday'];

const CAT_CFG = {
  General:   { cls: 'bg-gray-100 text-gray-600 border-gray-200',       bar: 'from-gray-400 to-gray-500' },
  Exam:      { cls: 'bg-red-100 text-red-600 border-red-200',           bar: 'from-red-400 to-rose-500' },
  Placement: { cls: 'bg-purple-100 text-purple-700 border-purple-200',  bar: 'from-purple-500 to-indigo-500' },
  Event:     { cls: 'bg-blue-100 text-blue-700 border-blue-200',        bar: 'from-blue-500 to-indigo-500' },
  Holiday:   { cls: 'bg-green-100 text-green-700 border-green-200',     bar: 'from-green-400 to-emerald-500' },
};
const getCatCfg = (cat) => CAT_CFG[cat] || CAT_CFG.General;

const EMPTY_FORM = {
  title: '', description: '', date: new Date().toISOString().split('T')[0],
  file_url: '', category: 'General',
};

// ── helpers ───────────────────────────────────────────────────
const formatDate = (d) => d
  ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  : '';

const isNew = (d) => d && (Date.now() - new Date(d).getTime()) < 7 * 24 * 60 * 60 * 1000;

const fileIcon = (url = '') => {
  const ext = url.split('.').pop().toLowerCase();
  if (['jpg','jpeg','png','gif','webp'].includes(ext)) return <Image size={14} />;
  return <FileText size={14} />;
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
const NoticeBoard = () => {
  const { role } = useOutletContext();
  const [notices, setNotices]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [catFilter, setCatFilter]   = useState('All');
  const [toast, setToast]           = useState({ show: false, message: '', type: 'success' });

  // Detail modal (view)
  const [viewNotice, setViewNotice] = useState(null);

  // Create / Edit modal
  const [showForm, setShowForm]     = useState(false);
  const [editNotice, setEditNotice] = useState(null);
  const [form, setForm]             = useState(EMPTY_FORM);
  const [saving, setSaving]         = useState(false);

  // File upload state
  const fileRef = useRef(null);
  const [uploading, setUploading]   = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null); // { url, original_name, size_kb }

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3500);
  };

  // ── load ──────────────────────────────────────────────────────
  const load = async () => {
    try {
      setLoading(true);
      const data = await getNotices();
      setNotices(data);
    } catch {
      showToast('Failed to load notices', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // ── filtered list ─────────────────────────────────────────────
  const filtered = notices.filter(n => {
    const q = search.toLowerCase();
    const matchSearch = n.title.toLowerCase().includes(q) || n.description.toLowerCase().includes(q);
    const matchCat    = catFilter === 'All' || (n.category || 'General') === catFilter;
    return matchSearch && matchCat;
  });

  // ── counts per category for badge numbers ─────────────────────
  const catCounts = notices.reduce((acc, n) => {
    const c = n.category || 'General';
    acc[c] = (acc[c] || 0) + 1;
    return acc;
  }, {});

  // ── open create form ──────────────────────────────────────────
  const openCreate = () => {
    setEditNotice(null);
    setForm(EMPTY_FORM);
    setUploadedFile(null);
    setShowForm(true);
  };

  const openEdit = (n) => {
    setEditNotice(n);
    setForm({ title: n.title, description: n.description, date: n.date, file_url: n.file_url || '', category: n.category || 'General' });
    setUploadedFile(n.file_url ? { url: n.file_url, original_name: n.file_url.split('/').pop() } : null);
    setShowForm(true);
  };

  // ── file upload handler ───────────────────────────────────────
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/upload/notice', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setUploadedFile(res.data);
      setForm(f => ({ ...f, file_url: res.data.url }));
      showToast(`Uploaded: ${res.data.original_name} (${res.data.size_kb} KB)`);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const removeFile = () => {
    setUploadedFile(null);
    setForm(f => ({ ...f, file_url: '' }));
  };

  // ── save notice ───────────────────────────────────────────────
  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { showToast('Title is required.', 'error'); return; }
    setSaving(true);
    try {
      if (editNotice) {
        await updateNotice(editNotice.id, form);
        showToast('Notice updated!');
      } else {
        await createNotice(form);
        showToast('Notice posted!');
      }
      await load();
      setShowForm(false);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to save.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // ── delete ────────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this notice?')) return;
    try {
      await deleteNotice(id);
      setNotices(prev => prev.filter(n => n.id !== id));
      if (viewNotice?.id === id) setViewNotice(null);
      showToast('Notice deleted.');
    } catch {
      showToast('Failed to delete.', 'error');
    }
  };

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
          <h1 className="text-2xl font-bold text-gray-900">Notice Board</h1>
          <p className="text-gray-500 mt-0.5 text-sm">
            {filtered.length} notice{filtered.length !== 1 ? 's' : ''} · {notices.filter(n => isNew(n.date)).length} new this week
          </p>
        </div>
        {(role === 'admin' || role === 'mentor') && (
          <button onClick={openCreate}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition shadow-sm font-semibold text-sm">
            <Plus size={16} /> Post Notice
          </button>
        )}
      </div>
      </FadeIn>

      {/* ── Search + Category Tabs ───────────────────────────────── */}
      <FadeIn delay={80}>
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search notices..."
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-white"
          />
          {search && (
            <button onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X size={14} />
            </button>
          )}
        </div>

        {/* Category tabs */}
        <div className="flex gap-1.5 flex-wrap">
          {CATEGORIES.map(cat => {
            const count = cat === 'All' ? notices.length : (catCounts[cat] || 0);
            return (
              <button key={cat} onClick={() => setCatFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5
                  ${catFilter === cat
                    ? 'bg-primary-600 text-white border-primary-600 shadow-sm'
                    : 'bg-white text-gray-500 border-gray-200 hover:border-primary-300 hover:text-primary-600'}`}>
                {cat}
                {count > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold
                    ${catFilter === cat ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Notice Grid ─────────────────────────────────────────── */}
      </FadeIn>
      <FadeIn delay={140}>
      {loading ? (
        <div className="flex justify-center items-center h-48">
          <Loader2 className="animate-spin text-primary-600" size={32} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-16 text-center border border-gray-100 shadow-sm">
          <ClipboardList size={40} className="text-gray-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-gray-700">No notices found</h3>
          <p className="text-gray-400 text-sm mt-1">
            {search || catFilter !== 'All' ? 'Try adjusting your search or filter.' : 'No announcements yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(notice => {
            const cat     = notice.category || 'General';
            const cfg     = getCatCfg(cat);
            const fresh   = isNew(notice.date);
            const hasFile = !!notice.file_url;

            return (
              <div key={notice.id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col group overflow-hidden cursor-pointer"
                onClick={() => setViewNotice(notice)}
              >
                {/* Colour top strip */}
                <div className={`h-1 bg-gradient-to-r ${cfg.bar}`} />

                <div className="p-5 flex flex-col flex-1">
                  {/* Category + badges + actions */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${cfg.cls}`}>
                        {cat}
                      </span>
                      {fresh && (
                        <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-600 border border-amber-200">
                          <Bell size={9} /> New
                        </span>
                      )}
                      {hasFile && (
                        <span className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100">
                          <Paperclip size={9} /> File
                        </span>
                      )}
                    </div>
                    {(role === 'admin' || role === 'mentor') && (
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={e => e.stopPropagation()}>
                        <button onClick={() => openEdit(notice)}
                          className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors">
                          <Edit2 size={13} />
                        </button>
                        <button onClick={() => handleDelete(notice.id)}
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Title */}
                  <h3 className="font-bold text-gray-900 leading-snug mb-2 group-hover:text-primary-600 transition-colors">
                    {notice.title}
                  </h3>

                  {/* Description preview */}
                  <p className="text-gray-500 text-sm leading-relaxed flex-1 line-clamp-3">
                    {notice.description}
                  </p>

                  {/* Footer */}
                  <div className="mt-4 pt-3 border-t border-gray-50 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs text-gray-400">
                      <Calendar size={11} /> {formatDate(notice.date)}
                    </span>
                    <span className="text-xs text-primary-500 font-semibold">Read more →</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </FadeIn>

      {/* ════════════════════════════════════════════════════
          MODAL: Notice Detail View
      ════════════════════════════════════════════════════ */}
      {viewNotice && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setViewNotice(null)}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}>
            {/* Colour strip */}
            <div className={`h-1.5 bg-gradient-to-r ${getCatCfg(viewNotice.category || 'General').bar} rounded-t-3xl`} />

            <div className="p-6">
              {/* Header */}
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getCatCfg(viewNotice.category || 'General').cls}`}>
                      {viewNotice.category || 'General'}
                    </span>
                    {isNew(viewNotice.date) && (
                      <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-600">
                        <Bell size={9} /> New
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl font-bold text-gray-900 leading-snug">{viewNotice.title}</h2>
                  <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                    <Calendar size={11} /> {formatDate(viewNotice.date)}
                  </p>
                </div>
                <button onClick={() => setViewNotice(null)}
                  className="p-2 rounded-xl hover:bg-gray-100 text-gray-400 flex-shrink-0">
                  <X size={18} />
                </button>
              </div>

              {/* Full description */}
              <div className="prose prose-sm max-w-none">
                <p className="text-gray-600 leading-relaxed text-sm whitespace-pre-wrap">
                  {viewNotice.description}
                </p>
              </div>

              {/* File attachment */}
              {viewNotice.file_url && (
                <div className="mt-5 p-4 bg-blue-50 border border-blue-100 rounded-2xl">
                  <p className="text-xs font-bold text-blue-700 mb-2 flex items-center gap-1.5">
                    <Paperclip size={13} /> Attachment
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-xl border border-blue-100 flex items-center justify-center text-blue-500">
                      {fileIcon(viewNotice.file_url)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-700 truncate">
                        {viewNotice.file_url.split('/').pop()}
                      </p>
                    </div>
                    <a
                      href={`http://localhost:8000${viewNotice.file_url}`}
                      target="_blank" rel="noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 text-white text-xs font-semibold rounded-lg hover:bg-primary-700 transition-all flex-shrink-0"
                      onClick={e => e.stopPropagation()}
                    >
                      <Download size={12} /> Download
                    </a>
                  </div>
                </div>
              )}

              {/* Admin actions in detail view */}
              {(role === 'admin' || role === 'mentor') && (
                <div className="flex gap-3 mt-5 pt-4 border-t border-gray-100">
                  <button onClick={() => { setViewNotice(null); openEdit(viewNotice); }}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 border border-gray-200 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-all">
                    <Edit2 size={14} /> Edit
                  </button>
                  <button onClick={() => handleDelete(viewNotice.id)}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-red-50 border border-red-100 text-red-600 text-sm font-semibold rounded-xl hover:bg-red-100 transition-all">
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════
          MODAL: Create / Edit Notice
      ════════════════════════════════════════════════════ */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 sticky top-0 bg-white rounded-t-3xl z-10">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <FileText size={17} className="text-primary-600" />
                {editNotice ? 'Edit Notice' : 'Post New Notice'}
              </h2>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-xl hover:bg-gray-100 text-gray-400">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              {/* Title */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Title *</label>
                <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="Notice title..." required
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50" />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description *</label>
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Detailed notice content..." rows={4} required
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50 resize-none" />
              </div>

              {/* Date + Category */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Date *</label>
                  <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} required
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Category</label>
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-gray-50">
                    {CATEGORIES.filter(c => c !== 'All').map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              {/* File upload */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Attachment <span className="text-gray-400 font-normal">(PDF, image, Word — max 10MB)</span>
                </label>

                {uploadedFile ? (
                  /* Uploaded file preview */
                  <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-100 rounded-xl">
                    <div className="w-9 h-9 bg-white rounded-lg border border-green-200 flex items-center justify-center text-green-600 flex-shrink-0">
                      {fileIcon(uploadedFile.url)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-700 truncate">{uploadedFile.original_name}</p>
                      {uploadedFile.size_kb && (
                        <p className="text-xs text-gray-400">{uploadedFile.size_kb} KB</p>
                      )}
                    </div>
                    <button type="button" onClick={removeFile}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors flex-shrink-0">
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  /* Upload drop zone */
                  <div
                    onClick={() => fileRef.current?.click()}
                    className="border-2 border-dashed border-gray-200 rounded-xl p-5 text-center cursor-pointer hover:border-primary-300 hover:bg-primary-50/30 transition-all"
                  >
                    {uploading ? (
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 size={22} className="animate-spin text-primary-500" />
                        <p className="text-sm text-gray-500 font-medium">Uploading...</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2">
                        <Upload size={22} className="text-gray-400" />
                        <p className="text-sm text-gray-500 font-medium">Click to upload a file</p>
                        <p className="text-xs text-gray-400">PDF, JPG, PNG, Word · max 10MB</p>
                      </div>
                    )}
                    <input ref={fileRef} type="file" className="hidden"
                      accept=".pdf,.jpg,.jpeg,.png,.gif,.webp,.doc,.docx"
                      onChange={handleFileUpload} />
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)}
                  className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-all">
                  Cancel
                </button>
                <button type="submit" disabled={saving || uploading}
                  className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm">
                  {saving ? <Loader2 size={14} className="animate-spin" /> : null}
                  {editNotice ? 'Update Notice' : 'Post Notice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default NoticeBoard;
