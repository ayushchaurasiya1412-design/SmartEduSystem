import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Mail, Briefcase, Calendar, FileText, ExternalLink, Search, ChevronDown, CheckCircle, Clock, XCircle } from 'lucide-react';
import { getDetailedApplications, updateApplicationStatus } from '../api/placements';
import { FadeIn, FadeInGroup, ScaleIn } from '../utils/animations';

const STATUS_CONFIG = {
  Pending:  { color: 'bg-amber-50 text-amber-600 border-amber-200',  dot: 'bg-amber-400',  Icon: Clock },
  Accepted: { color: 'bg-green-50 text-green-600 border-green-200',  dot: 'bg-green-500',  Icon: CheckCircle },
  Rejected: { color: 'bg-red-50  text-red-600   border-red-200',    dot: 'bg-red-500',    Icon: XCircle },
};

const BAR_COLORS = {
  Pending:  'bg-amber-400',
  Accepted: 'bg-green-500',
  Rejected: 'bg-red-500',
};

const Applications = () => {
  const { role } = useOutletContext();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

  useEffect(() => { fetchApplications(); }, []);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const data = await getDetailedApplications();
      setApplications(data);
    } catch (error) {
      console.error('Failed to fetch applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3500);
  };

  const handleStatusChange = async (appId, newStatus) => {
    setUpdatingId(appId);
    try {
      await updateApplicationStatus(appId, newStatus);
      setApplications(prev =>
        prev.map(a => a.id === appId ? { ...a, status: newStatus } : a)
      );
      showToast(`Status updated to "${newStatus}"`);
    } catch (err) {
      console.error(err);
      showToast('Failed to update status.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredApplications = applications.filter(app =>
    app.student_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    app.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    app.student_email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (role !== 'admin' && role !== 'mentor') {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center">
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-4">
          <FileText size={32} />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Access Denied</h2>
        <p className="text-gray-500 mt-2">Only Admins and Mentors can view student applications.</p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Student Applications</h1>
          <p className="text-gray-500 mt-1">Review and manage placement & internship applications</p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search applicants or companies..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none text-sm transition-all"
          />
        </div>
      </div>

      {/* Summary chips */}
      {!loading && applications.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {['Pending', 'Accepted', 'Rejected'].map(s => {
            const count = applications.filter(a => (a.status || 'Pending') === s).length;
            const cfg = STATUS_CONFIG[s];
            return (
              <div key={s} className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold ${cfg.color}`}>
                <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                {s}: {count}
              </div>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
        </div>
      ) : filteredApplications.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-sm">
          <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText size={32} className="text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-1">No applications found</h3>
          <p className="text-gray-500">
            {searchTerm ? 'Try searching with different keywords.' : 'When students apply for jobs, they will appear here.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredApplications.map((app) => {
            const status = app.status || 'Pending';
            const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.Pending;
            const StatusIcon = cfg.Icon;
            const isUpdating = updatingId === app.id;

            return (
              <div key={app.id} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all overflow-hidden relative">
                {/* Left status bar */}
                <div className={`absolute top-0 left-0 w-1.5 h-full rounded-l-2xl ${BAR_COLORS[status] || 'bg-primary-500'}`} />

                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  {/* Student info */}
                  <div className="flex items-start space-x-4">
                    <div className="w-12 h-12 bg-primary-50 text-primary-600 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-xl">
                      {app.student_name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">{app.student_name}</h3>
                      <div className="flex flex-wrap items-center gap-y-1 gap-x-4 mt-1">
                        <a href={`mailto:${app.student_email}`} className="flex items-center text-sm text-gray-500 hover:text-primary-600 transition-colors">
                          <Mail size={14} className="mr-1.5" />
                          {app.student_email}
                        </a>
                        <div className="flex items-center text-sm text-gray-500">
                          <Calendar size={14} className="mr-1.5" />
                          {new Date(app.timestamp).toLocaleDateString()} at {new Date(app.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right side: company + status controls */}
                  <div className="flex flex-col sm:flex-row lg:items-center gap-4">
                    {/* Company card */}
                    <div className="bg-gray-50 rounded-xl p-3 flex items-center space-x-3 min-w-[200px]">
                      <div className="w-8 h-8 bg-white text-purple-600 rounded-lg flex items-center justify-center shadow-sm">
                        <Briefcase size={16} />
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none mb-1">Applying For</p>
                        <h4 className="text-sm font-bold text-gray-900 leading-tight">{app.company_name}</h4>
                        <p className="text-xs text-primary-600 font-medium">{app.job_role}</p>
                      </div>
                    </div>

                    {/* Status badge + dropdown (admin only) */}
                    <div className="flex items-center gap-3">
                      {role === 'admin' ? (
                        <div className="relative">
                          <select
                            value={status}
                            disabled={isUpdating}
                            onChange={(e) => handleStatusChange(app.id, e.target.value)}
                            className={`appearance-none pl-8 pr-8 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-offset-1 ${cfg.color} ${isUpdating ? 'opacity-60 cursor-wait' : ''}`}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Accepted">Accepted</option>
                            <option value="Rejected">Rejected</option>
                          </select>
                          {/* Left icon inside select */}
                          <StatusIcon size={13} className={`absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                            status === 'Accepted' ? 'text-green-600' : status === 'Rejected' ? 'text-red-600' : 'text-amber-500'
                          }`} />
                          <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                          {isUpdating && (
                            <div className="absolute inset-0 flex items-center justify-center bg-white/60 rounded-xl">
                              <div className="animate-spin h-3.5 w-3.5 border-2 border-gray-400 border-b-transparent rounded-full" />
                            </div>
                          )}
                        </div>
                      ) : (
                        /* Mentor sees read-only badge */
                        <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${cfg.color}`}>
                          <StatusIcon size={13} />
                          {status}
                        </span>
                      )}

                      {app.resume && (
                        <a
                          href={app.resume}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2.5 bg-gray-50 text-gray-600 hover:bg-primary-50 hover:text-primary-600 rounded-xl transition-all shadow-sm flex items-center text-sm font-medium"
                          title="View Resume"
                        >
                          <ExternalLink size={16} className="mr-1.5" />
                          Resume
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Cover Letter */}
                <div className="mt-6 pt-6 border-t border-gray-50">
                  <h5 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3 flex items-center">
                    <FileText size={12} className="mr-1.5" /> Cover Letter
                  </h5>
                  <div className="bg-gray-50/50 rounded-xl p-4 text-sm text-gray-600 leading-relaxed italic border border-gray-100/50">
                    "{app.cover_letter}"
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Toast */}
      {toast.show && (
        <div className={`fixed bottom-6 right-6 z-[100] flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl text-white text-sm font-medium transition-all ${toast.type === 'success' ? 'bg-gray-900' : 'bg-red-600'}`}>
          <CheckCircle size={16} className="text-green-400 flex-shrink-0" />
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default Applications;
