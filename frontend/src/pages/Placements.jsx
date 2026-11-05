import React, { useState, useEffect, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Plus, Edit2, Trash2, MapPin, DollarSign,
  Briefcase, CheckCircle, X, Send, User, Mail, FileText,
  Search, Filter, Clock, Upload, File, Trash
} from 'lucide-react';
import { getPlacements, createPlacement, updatePlacement, deletePlacement, applyForJob, getApplications } from '../api/placements';
import { API_BASE } from '../api/config';
import { FadeIn, FadeInGroup, ScaleIn } from '../utils/animations';

const LOCATION_TYPES = ['All', 'Remote', 'On-site', 'Hybrid'];

const STATUS_BADGE = {
  Pending:  'bg-amber-50 text-amber-600 border border-amber-200',
  Accepted: 'bg-green-50 text-green-600 border border-green-200',
  Rejected: 'bg-red-50 text-red-500 border border-red-200',
};

const isDeadlineSoon = (deadline) => {
  const diff = new Date(deadline) - Date.now();
  return diff > 0 && diff < 7 * 24 * 60 * 60 * 1000;
};

const isExpired = (deadline) => new Date(deadline) < new Date();

const Placements = () => {
  const { user, role } = useOutletContext();
  const [placements, setPlacements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('All');
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [myApplications, setMyApplications] = useState([]); // full objects for status view

  // Admin placement modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentPlacement, setCurrentPlacement] = useState(null);
  const [formData, setFormData] = useState({
    company_name: '', role: '', location: '', salary: '', deadline: '', description: '',
  });

  // Apply modal
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);
  const [applyForm, setApplyForm] = useState({ cover_letter: '' });
  const [resumeFile, setResumeFile] = useState(null);      // File object
  const [resumeUploaded, setResumeUploaded] = useState(null); // { url, original_name }
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);
  const [submitting, setSubmitting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [pData, apps] = await Promise.all([
        getPlacements(),
        getApplications(user.email),
      ]);
      setPlacements(pData);
      setMyApplications(apps);
      setAppliedJobs(apps.map((a) => a.jobId));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000);
  };

  // Admin handlers
  const handleOpenModal = (p = null) => {
    if (p) {
      setCurrentPlacement(p);
      setFormData({ company_name: p.company_name, role: p.role, location: p.location, salary: p.salary, deadline: p.deadline, description: p.description });
    } else {
      setCurrentPlacement(null);
      setFormData({ company_name: '', role: '', location: '', salary: '', deadline: new Date().toISOString().split('T')[0], description: '' });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (currentPlacement) await updatePlacement(currentPlacement.id, formData);
      else await createPlacement(formData);
      await fetchData();
      setIsModalOpen(false);
      showToast(currentPlacement ? 'Opportunity updated!' : 'Opportunity posted!');
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this opportunity?')) return;
    try {
      await deletePlacement(id);
      setPlacements((prev) => prev.filter((p) => p.id !== id));
      showToast('Opportunity deleted.');
    } catch (e) {
      console.error(e);
    }
  };

  // Apply handlers
  const handleOpenApply = (jobId) => {
    setSelectedJob(jobId);
    setApplyForm({ cover_letter: '' });
    setResumeFile(null);
    setResumeUploaded(null);
    setUploadError('');
    setIsApplyModalOpen(true);
  };

  const handleResumeSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setUploadError('Only PDF files are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('File size must be under 5MB.');
      return;
    }
    setUploadError('');
    setResumeFile(file);
    setUploadingResume(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${API_BASE}/upload/resume`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json();
        setUploadError(err.detail || 'Upload failed.');
        setResumeFile(null);
        return;
      }
      const data = await res.json();
      setResumeUploaded(data);
    } catch {
      setUploadError('Upload failed. Please try again.');
      setResumeFile(null);
    } finally {
      setUploadingResume(false);
    }
  };

  const handleRemoveResume = () => {
    setResumeFile(null);
    setResumeUploaded(null);
    setUploadError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleApply = async (e) => {
    e.preventDefault();
    if (!selectedJob) return;
    setSubmitting(true);
    try {
      await applyForJob({
        jobId: selectedJob,
        student_name: user.name,
        student_email: user.email,
        resume: resumeUploaded ? `${API_BASE}${resumeUploaded.url}` : '',
        cover_letter: applyForm.cover_letter,
      });
      if (!appliedJobs.includes(selectedJob)) setAppliedJobs((prev) => [...prev, selectedJob]);
      setIsApplyModalOpen(false);
      showToast('Application submitted successfully!');
    } catch (e) {
      const msg = e.response?.data?.detail;
      showToast(typeof msg === 'string' ? msg : 'Failed to submit.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const getLocationType = (loc) => {
    const l = loc.toLowerCase();
    if (l.includes('remote')) return 'Remote';
    if (l.includes('hybrid')) return 'Hybrid';
    return 'On-site';
  };

  const locationBadge = {
    Remote: 'bg-green-100 text-green-700',
    Hybrid: 'bg-blue-100 text-blue-700',
    'On-site': 'bg-amber-100 text-amber-700',
  };

  const filteredPlacements = placements.filter((p) => {
    const matchSearch =
      p.company_name.toLowerCase().includes(search.toLowerCase()) ||
      p.role.toLowerCase().includes(search.toLowerCase()) ||
      p.location.toLowerCase().includes(search.toLowerCase());
    const matchLocation =
      locationFilter === 'All' || getLocationType(p.location) === locationFilter;
    const matchTab =
      activeTab === 'all' || (activeTab === 'applied' && appliedJobs.includes(p.id));
    return matchSearch && matchLocation && matchTab;
  });

  const selectedJobData = placements.find((p) => p.id === selectedJob);

  return (
    <div className="space-y-6">
      {/* Header */}
      <FadeIn>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Placements & Internships</h1>
          <p className="text-gray-500 mt-1 text-sm">
            {placements.length} opportunit{placements.length !== 1 ? 'ies' : 'y'} available
            {role === 'student' && appliedJobs.length > 0 && ` · ${appliedJobs.length} applied`}
          </p>
        </div>
        {role === 'admin' ? (
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition shadow-sm shadow-primary-500/30 font-medium text-sm"
          >
            <Plus size={18} /> Add Opportunity
          </button>
        ) : (
          <div className="flex bg-gray-100 p-1 rounded-xl gap-1">
            {[
              { id: 'all', label: 'All Jobs' },
              { id: 'applied', label: `My Applications (${appliedJobs.length})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                  activeTab === t.id ? 'bg-white shadow-sm text-primary-600' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>
      </FadeIn>

      {/* Filters */}
      <FadeIn delay={80}>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search company, role, location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-white"
          />
        </div>
        <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl px-3 py-1">
          <Filter size={13} className="text-gray-400 flex-shrink-0 mr-1" />
          {LOCATION_TYPES.map((lt) => (
            <button
              key={lt}
              onClick={() => setLocationFilter(lt)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                locationFilter === lt ? 'bg-primary-600 text-white' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'
              }`}
            >
              {lt}
            </button>
          ))}
        </div>
      </div>

      {/* My Applications Status Panel — student only */}
      {role === 'student' && activeTab === 'applied' && (
        <div className="space-y-4">
          {myApplications.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-sm">
              <Briefcase size={40} className="text-gray-300 mx-auto mb-3" />
              <h3 className="text-lg font-semibold text-gray-700">No applications yet</h3>
              <p className="text-gray-400 text-sm mt-1">Browse all jobs and hit "Apply Now" to get started!</p>
            </div>
          ) : (
            myApplications.map((app) => {
              const job = placements.find((p) => p.id === app.jobId);
              const status = app.status || 'Pending';
              return (
                <div key={app.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="w-12 h-12 bg-primary-50 text-primary-600 rounded-xl flex items-center justify-center font-bold text-xl flex-shrink-0 border border-primary-100">
                    {job ? job.company_name.charAt(0) : '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-900">{job ? job.company_name : 'Unknown Company'}</h3>
                    <p className="text-sm text-primary-600 font-medium">{job ? job.role : 'Unknown Role'}</p>
                    <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                      <Clock size={11} /> Applied {new Date(app.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className={`px-3 py-1.5 rounded-xl text-xs font-bold ${STATUS_BADGE[status] || STATUS_BADGE.Pending}`}>
                      {status === 'Pending' ? '⏳ Pending' : status === 'Accepted' ? '✅ Accepted' : '❌ Rejected'}
                    </span>
                    {app.resume && (
                      <a href={app.resume} target="_blank" rel="noopener noreferrer"
                        className="text-xs text-primary-600 hover:underline flex items-center gap-1 font-medium">
                        <FileText size={13} /> Resume
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Jobs Grid — hidden when student is on My Applications tab */}
      </FadeIn>
      <FadeIn delay={140}>
      {activeTab !== 'applied' && (
      <>{/* Content */}
      {loading ? (
        <div className="flex justify-center items-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      ) : filteredPlacements.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-sm">
          <Briefcase size={40} className="text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-gray-700">
            {activeTab === 'applied' ? 'No applications yet' : 'No opportunities found'}
          </h3>
          <p className="text-gray-400 text-sm mt-1">
            {activeTab === 'applied' ? 'Browse all jobs and apply!' : 'Try adjusting your search or filters.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPlacements.map((p) => {
            const applied = appliedJobs.includes(p.id);
            const expired = isExpired(p.deadline);
            const soon = isDeadlineSoon(p.deadline);
            const locType = getLocationType(p.location);

            return (
              <div
                key={p.id}
                className={`bg-white rounded-2xl border shadow-sm hover:shadow-md transition-all duration-200 flex flex-col overflow-hidden group ${
                  expired ? 'border-gray-100 opacity-70' : 'border-gray-100'
                }`}
              >
                {/* Status bar */}
                <div className={`h-1 w-full ${expired ? 'bg-gray-200' : soon ? 'bg-amber-400' : 'bg-gradient-to-r from-primary-500 to-indigo-500'}`} />

                <div className="p-5 flex flex-col flex-1">
                  {/* Company + actions */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 bg-primary-50 text-primary-600 rounded-xl flex items-center justify-center font-bold text-lg flex-shrink-0 border border-primary-100">
                        {p.company_name.charAt(0)}
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 leading-tight">{p.company_name}</h3>
                        <p className="text-primary-600 font-medium text-xs mt-0.5">{p.role}</p>
                      </div>
                    </div>
                    {role === 'admin' && (
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => handleOpenModal(p)} className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors">
                          <Edit2 size={14} />
                        </button>
                        <button onClick={() => handleDelete(p.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Description */}
                  <p className="text-gray-500 text-xs leading-relaxed mb-4 line-clamp-2">{p.description}</p>

                  {/* Details */}
                  <div className="space-y-1.5 mb-4 flex-1">
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <MapPin size={12} className="text-gray-400 flex-shrink-0" />
                      <span className="truncate">{p.location}</span>
                      <span className={`ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${locationBadge[locType]}`}>
                        {locType}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <DollarSign size={12} className="text-gray-400 flex-shrink-0" />
                      <span className="font-medium text-gray-700">{p.salary}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <Clock size={12} className={`flex-shrink-0 ${expired ? 'text-red-400' : soon ? 'text-amber-500' : 'text-gray-400'}`} />
                      <span className={`font-medium ${expired ? 'text-red-500' : soon ? 'text-amber-600' : 'text-gray-500'}`}>
                        {expired ? 'Deadline passed' : soon ? `Closing soon — ${new Date(p.deadline).toLocaleDateString()}` : `Apply by ${new Date(p.deadline).toLocaleDateString()}`}
                      </span>
                    </div>
                  </div>

                  {/* Action */}
                  {role === 'student' && (
                    <div className="pt-3 border-t border-gray-50">
                      {applied && (
                        <div className="flex items-center gap-1.5 text-xs text-green-600 font-semibold mb-2 px-1">
                          <CheckCircle size={13} /> Application submitted
                        </div>
                      )}
                      <button
                        onClick={() => !expired && handleOpenApply(p.id)}
                        disabled={expired}
                        className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                          expired
                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                            : applied
                            ? 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                            : 'bg-primary-600 text-white hover:bg-primary-700 shadow-sm shadow-primary-500/30'
                        }`}
                      >
                        {expired ? 'Expired' : applied ? <><Send size={13} /> Apply Again</> : <><Send size={13} /> Apply Now</>}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      </>)}
      </FadeIn>
      {/* Admin Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Briefcase size={18} className="text-primary-600" />
                {currentPlacement ? 'Edit Opportunity' : 'Add Opportunity'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Company Name', field: 'company_name', placeholder: 'e.g. Google' },
                  { label: 'Role / Position', field: 'role', placeholder: 'e.g. SDE Intern' },
                  { label: 'Location', field: 'location', placeholder: 'e.g. Remote' },
                  { label: 'Salary / Stipend', field: 'salary', placeholder: 'e.g. ₹50,000/month' },
                ].map(({ label, field, placeholder }) => (
                  <div key={field}>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
                    <input
                      type="text"
                      required
                      value={formData[field]}
                      onChange={(e) => setFormData({ ...formData, [field]: e.target.value })}
                      placeholder={placeholder}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none"
                    />
                  </div>
                ))}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Application Deadline</label>
                <input
                  type="date"
                  required
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
                <textarea
                  required
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none resize-none"
                />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-medium rounded-xl hover:bg-gray-200 transition text-sm">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition text-sm shadow-sm shadow-primary-500/30 disabled:opacity-60 flex items-center justify-center gap-2">
                  {saving ? <><div className="animate-spin h-4 w-4 border-2 border-white border-b-transparent rounded-full" /> Saving...</> : currentPlacement ? 'Update' : 'Post Opportunity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Apply Modal */}
      {isApplyModalOpen && selectedJobData && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Send size={18} className="text-primary-600" /> Submit Application
              </h2>
              <button onClick={() => setIsApplyModalOpen(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition">
                <X size={20} />
              </button>
            </div>

            {/* Job Summary */}
            <div className="px-6 py-3 bg-primary-50 border-b border-primary-100 flex items-center gap-3">
              <div className="w-9 h-9 bg-primary-100 text-primary-600 rounded-lg flex items-center justify-center font-bold">
                {selectedJobData.company_name.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">{selectedJobData.company_name}</p>
                <p className="text-xs text-primary-600 font-medium">{selectedJobData.role}</p>
              </div>
            </div>

            <form onSubmit={handleApply} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Name</label>
                  <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                    <User size={13} className="text-gray-400" />
                    <span className="text-sm text-gray-600 truncate">{user.name}</span>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Email</label>
                  <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl">
                    <Mail size={13} className="text-gray-400" />
                    <span className="text-sm text-gray-600 truncate">{user.email}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Resume <span className="text-gray-400 font-normal">(PDF, max 5MB)</span>
                </label>

                {/* Hidden file input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={handleResumeSelect}
                />

                {/* Not uploaded yet */}
                {!resumeFile && !resumeUploaded && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full border-2 border-dashed border-gray-200 hover:border-primary-400 hover:bg-primary-50/30 rounded-xl py-5 flex flex-col items-center gap-2 transition-all group"
                  >
                    <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center group-hover:bg-primary-100 transition-colors">
                      <Upload size={18} className="text-primary-500" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-700 group-hover:text-primary-600 transition-colors">
                        Click to upload Resume
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">PDF only · Max 5MB</p>
                    </div>
                  </button>
                )}

                {/* Uploading */}
                {resumeFile && uploadingResume && (
                  <div className="w-full border border-gray-200 rounded-xl px-4 py-3 flex items-center gap-3 bg-gray-50">
                    <div className="animate-spin h-5 w-5 border-2 border-primary-500 border-t-transparent rounded-full flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-700 truncate">{resumeFile.name}</p>
                      <p className="text-xs text-gray-400">Uploading...</p>
                    </div>
                  </div>
                )}

                {/* Uploaded successfully */}
                {resumeUploaded && !uploadingResume && (
                  <div className="w-full border border-green-200 bg-green-50 rounded-xl px-4 py-3 flex items-center gap-3">
                    <div className="w-9 h-9 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <File size={18} className="text-red-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">{resumeUploaded.original_name}</p>
                      <p className="text-xs text-green-600 font-medium flex items-center gap-1">
                        <CheckCircle size={11} /> Uploaded successfully
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveResume}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
                      title="Remove"
                    >
                      <Trash size={14} />
                    </button>
                  </div>
                )}

                {/* Upload error */}
                {uploadError && (
                  <p className="text-xs text-red-500 font-medium mt-1.5 flex items-center gap-1">
                    <X size={12} /> {uploadError}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Cover Letter</label>
                <textarea
                  required
                  rows={4}
                  value={applyForm.cover_letter}
                  onChange={(e) => setApplyForm({ ...applyForm, cover_letter: e.target.value })}
                  placeholder="Explain why you're a great fit for this role..."
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none resize-none"
                />
              </div>

              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setIsApplyModalOpen(false)} className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-medium rounded-xl hover:bg-gray-200 transition text-sm">Cancel</button>
                <button type="submit" disabled={submitting} className="flex-1 py-2.5 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition text-sm shadow-sm shadow-primary-500/30 disabled:opacity-60 flex items-center justify-center gap-2">
                  {submitting ? <><div className="animate-spin h-4 w-4 border-2 border-white border-b-transparent rounded-full" /> Submitting...</> : <><Send size={14} /> Submit</>}
                </button>
              </div>
            </form>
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

export default Placements;
