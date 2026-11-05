import React, { useState, useEffect } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import {
  ClipboardList, Briefcase, Award, TrendingUp, Users,
  Activity, Bell, FileText, BookOpen, MessageSquare,
  Calendar, ArrowUpRight, CheckCircle2, Clock, GraduationCap
} from 'lucide-react';
import api from '../api/config';
import { getNotices } from '../api/notices';
import { getPlacements } from '../api/placements';
import { getStudentPerformance } from '../api/performance';
import { FadeIn, FadeInGroup, ScaleIn } from '../utils/animations';

const Dashboard = () => {
  const { user, role } = useOutletContext();

  const [activities, setActivities]     = useState([]);
  const [notices, setNotices]           = useState([]);
  const [placements, setPlacements]     = useState([]);
  const [performance, setPerformance]   = useState(null);
  const [totalUsers, setTotalUsers]     = useState(0);
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalCourses, setTotalCourses] = useState(0);
  const [totalApplications, setTotalApplications] = useState(0);
  const [loading, setLoading]           = useState(true);

  const fetchData = async () => {
    try {
      const [actRes, notRes, plcRes] = await Promise.allSettled([
        api.get('/activities'),
        getNotices(),
        getPlacements(),
      ]);
      if (actRes.status === 'fulfilled') setActivities(actRes.value.data || []);
      if (notRes.status === 'fulfilled') setNotices(notRes.value || []);
      if (plcRes.status === 'fulfilled') setPlacements(plcRes.value || []);

      // Fetch performance based on role
      if (role === 'student') {
        const perfRes = await getStudentPerformance(user.email).catch(() => null);
        if (perfRes) setPerformance(perfRes);
      }

      // Fetch admin stats
      if (role === 'admin' || role === 'mentor') {
        const [usersRes, coursesRes, appsRes] = await Promise.allSettled([
          api.get('/users'),
          api.get('/courses'),
          api.get('/applications/detailed'),
        ]);
        if (usersRes.status === 'fulfilled') {
          const users = usersRes.value.data || [];
          setTotalUsers(users.length);
          setTotalStudents(users.filter(u => u.role === 'student').length);
        }
        if (coursesRes.status === 'fulfilled') setTotalCourses((coursesRes.value.data || []).length);
        if (appsRes.status === 'fulfilled') setTotalApplications((appsRes.value.data || []).length);
      }
    } catch (err) {
      console.error('Dashboard fetch error', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [role]);

  // ── Stat cards per role ──────────────────────────────────────────
  const stats = role === 'admin'
    ? [
        { title: 'Total Users',     value: totalUsers.toString(),        icon: <Users size={22} className="text-purple-600" />,  bg: 'bg-purple-50',  link: '/users',       change: `${totalStudents} students` },
        { title: 'Active Courses',  value: totalCourses.toString(),       icon: <BookOpen size={22} className="text-teal-600" />, bg: 'bg-teal-50',    link: '/courses',     change: 'Enrolled now' },
        { title: 'Opportunities',   value: placements.length.toString(),  icon: <Briefcase size={22} className="text-indigo-600" />, bg: 'bg-indigo-50', link: '/placements', change: 'Open roles' },
        { title: 'Applications',    value: totalApplications.toString(),  icon: <FileText size={22} className="text-green-600" />, bg: 'bg-green-50',   link: '/applications', change: 'Total received' },
      ]
    : role === 'mentor'
    ? [
        { title: 'Students',       value: totalStudents.toString(),       icon: <GraduationCap size={22} className="text-blue-600" />,   bg: 'bg-blue-50',   link: '/users',      change: 'Registered' },
        { title: 'Active Courses', value: totalCourses.toString(),        icon: <BookOpen size={22} className="text-teal-600" />,         bg: 'bg-teal-50',   link: '/courses',    change: 'Running' },
        { title: 'Opportunities',  value: placements.length.toString(),   icon: <Briefcase size={22} className="text-indigo-600" />,      bg: 'bg-indigo-50', link: '/placements', change: 'Open now' },
        { title: 'Applications',   value: totalApplications.toString(),   icon: <FileText size={22} className="text-amber-600" />,        bg: 'bg-amber-50',  link: '/applications', change: 'Total received' },
      ]
    : [
        { title: 'My Score',       value: performance ? `${performance.average_score_percent}%` : '—', icon: <Award size={22} className="text-amber-600" />,    bg: 'bg-amber-50',   link: '/performance', change: 'Current avg' },
        { title: 'Attendance',     value: performance ? `${performance.overall_attendance_percent}%` : '—', icon: <Clock size={22} className="text-green-600" />, bg: 'bg-green-50',  link: '/performance', change: 'This semester' },
        { title: 'Notices',        value: notices.length.toString(),      icon: <ClipboardList size={22} className="text-blue-600" />,   bg: 'bg-blue-50',    link: '/notices',     change: 'Unread' },
        { title: 'Opportunities',  value: placements.length.toString(),   icon: <Briefcase size={22} className="text-indigo-600" />,     bg: 'bg-indigo-50',  link: '/placements',  change: 'Apply now' },
      ];

  const quickLinks = [
    { label: 'Notice Board', icon: <ClipboardList size={18} />, to: '/notices',     color: 'bg-blue-500' },
    { label: 'Placements',   icon: <Briefcase size={18} />,    to: '/placements',   color: 'bg-indigo-500' },
    { label: 'Courses',      icon: <BookOpen size={18} />,     to: '/courses',      color: 'bg-green-500' },
    { label: 'Messages',     icon: <MessageSquare size={18} />, to: '/messages',    color: 'bg-purple-500' },
  ];

  const activityTypeConfig = {
    notice:      { icon: <Bell size={14} />,        cls: 'bg-amber-100 text-amber-600' },
    application: { icon: <FileText size={14} />,    cls: 'bg-green-100 text-green-600' },
    user:        { icon: <Users size={14} />,        cls: 'bg-blue-100 text-blue-600' },
    placement:   { icon: <Briefcase size={14} />,   cls: 'bg-purple-100 text-purple-600' },
    course:      { icon: <BookOpen size={14} />,    cls: 'bg-teal-100 text-teal-600' },
    attendance:  { icon: <CheckCircle2 size={14} />,cls: 'bg-emerald-100 text-emerald-600' },
    performance: { icon: <TrendingUp size={14} />,  cls: 'bg-rose-100 text-rose-600' },
  };

  const formatTime = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return 'Recently';
    const diff = Date.now() - d;
    if (diff < 60000) return 'Just now';
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* ── Welcome Banner ─────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-primary-600 to-indigo-600 rounded-2xl p-6 text-white shadow-lg shadow-primary-500/20 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-64 h-full opacity-10 pointer-events-none">
          <svg viewBox="0 0 200 200" className="w-full h-full">
            <circle cx="150" cy="50"  r="80" fill="white" />
            <circle cx="50"  cy="150" r="60" fill="white" />
          </svg>
        </div>
        <div className="relative z-10">
          <p className="text-primary-200 text-sm font-medium mb-1">{greeting()},</p>
          <h1 className="text-2xl font-bold tracking-tight">{user.name} 👋</h1>
          <p className="text-primary-200 text-sm mt-1 capitalize">
            {role} · {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      {/* ── Stats Cards ────────────────────────────────────────────── */}
      <FadeIn delay={100}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <Link to={stat.link} key={i} className="group">
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 group-hover:-translate-y-0.5">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-11 h-11 ${stat.bg} rounded-xl flex items-center justify-center`}>
                  {stat.icon}
                </div>
                <ArrowUpRight size={16} className="text-gray-300 group-hover:text-primary-500 transition-colors" />
              </div>
              <p className="text-2xl font-extrabold text-gray-900">{stat.value}</p>
              <p className="text-sm font-medium text-gray-500 mt-0.5">{stat.title}</p>
              <p className="text-xs text-gray-400 mt-1">{stat.change}</p>
            </div>
          </Link>
        ))}
      </div>
      </FadeIn>

      {/* ── Quick Links ─────────────────────────────────────────────── */}
      <FadeIn delay={150}>
      <div>
        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">Quick Access</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickLinks.map((ql) => (
            <Link
              key={ql.to}
              to={ql.to}
              className="flex items-center gap-3 bg-white rounded-xl p-3.5 border border-gray-100 shadow-sm hover:shadow-md hover:border-primary-100 transition-all group"
            >
              <div className={`w-8 h-8 ${ql.color} rounded-lg flex items-center justify-center text-white flex-shrink-0`}>
                {ql.icon}
              </div>
              <span className="text-sm font-semibold text-gray-700 group-hover:text-primary-600 transition-colors">
                {ql.label}
              </span>
            </Link>
          ))}
        </div>
      </div>
      </FadeIn>

      {/* ── Main Content Grid ───────────────────────────────────────── */}
      <FadeIn delay={200}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Recent Notices */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-gray-900">Recent Notices</h3>
            <Link to="/notices" className="text-xs font-semibold text-primary-600 hover:underline flex items-center gap-1">
              View All <ArrowUpRight size={12} />
            </Link>
          </div>
          <div className="space-y-3">
            {notices.length === 0 ? (
              <p className="text-center text-gray-400 text-sm py-6">No notices yet.</p>
            ) : notices.slice(0, 3).map((n) => (
              <Link to="/notices" key={n.id} className="flex items-start gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors group">
                <div className="w-9 h-9 bg-blue-50 text-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Calendar size={16} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate group-hover:text-primary-600 transition-colors">{n.title}</p>
                  <p className="text-xs text-gray-400 truncate">{n.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Opportunities */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-gray-900">Opportunities</h3>
            <Link to="/placements" className="text-xs font-semibold text-primary-600 hover:underline flex items-center gap-1">
              View All <ArrowUpRight size={12} />
            </Link>
          </div>
          <div className="space-y-3">
            {placements.length === 0 ? (
              <p className="text-center text-gray-400 text-sm py-6">No opportunities yet.</p>
            ) : placements.slice(0, 3).map((p) => (
              <Link to="/placements" key={p.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors group">
                <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center font-bold text-base flex-shrink-0">
                  {p.company_name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate group-hover:text-primary-600 transition-colors">{p.company_name}</p>
                  <p className="text-xs text-gray-400 truncate">{p.role}</p>
                </div>
                <span className="text-[10px] font-bold bg-green-50 text-green-600 border border-green-100 px-2 py-0.5 rounded-md flex-shrink-0">Open</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Admin/Mentor: Activity Feed | Student: Performance Snapshot */}
        {role === 'admin' ? (
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-900">Recent Activity</h3>
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-500 flex items-center justify-center">
                <Activity size={14} />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1 max-h-64 pr-1">
              {activities.length === 0 ? (
                <p className="text-center text-gray-400 text-sm py-6">No activity yet.</p>
              ) : activities.slice(0, 10).map((act, idx) => {
                const cfg = activityTypeConfig[act.type] || { icon: <Activity size={14} />, cls: 'bg-gray-100 text-gray-500' };
                return (
                  <div key={act.id || idx} className={`flex items-start gap-3 py-3 ${idx !== 0 ? 'border-t border-gray-50' : ''}`}>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${cfg.cls}`}>{cfg.icon}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-800 leading-snug">{act.message}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{formatTime(act.time)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : role === 'mentor' ? (
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-900">Recent Activity</h3>
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-500 flex items-center justify-center">
                <Activity size={14} />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1 max-h-64 pr-1">
              {activities.length === 0 ? (
                <p className="text-center text-gray-400 text-sm py-6">No activity yet.</p>
              ) : activities.slice(0, 10).map((act, idx) => {
                const cfg = activityTypeConfig[act.type] || { icon: <Activity size={14} />, cls: 'bg-gray-100 text-gray-500' };
                return (
                  <div key={act.id || idx} className={`flex items-start gap-3 py-3 ${idx !== 0 ? 'border-t border-gray-50' : ''}`}>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${cfg.cls}`}>{cfg.icon}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-800 leading-snug">{act.message}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{formatTime(act.time)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-900">Performance Snapshot</h3>
              <Link to="/performance" className="text-xs font-semibold text-primary-600 hover:underline flex items-center gap-1">
                Details <ArrowUpRight size={12} />
              </Link>
            </div>
            {performance ? (
              <div className="space-y-3">
                {/* Score bar */}
                <div>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span className="font-medium">Average Score</span>
                    <span className="font-bold text-gray-900">{performance.average_score_percent}%</span>
                  </div>
                  <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-primary-500 to-indigo-500 rounded-full transition-all duration-700"
                      style={{ width: `${performance.average_score_percent}%` }} />
                  </div>
                </div>
                {/* Attendance bar */}
                <div>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span className="font-medium">Attendance</span>
                    <span className="font-bold text-gray-900">{performance.overall_attendance_percent}%</span>
                  </div>
                  <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full transition-all duration-700"
                      style={{ width: `${performance.overall_attendance_percent}%` }} />
                  </div>
                </div>
                {/* Subject breakdown */}
                <div className="pt-2 space-y-2">
                  {(performance.subjects || []).slice(0, 3).map((s, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className="text-gray-600 font-medium truncate">{s.subject}</span>
                      <span className={`font-bold ml-2 ${s.marks_obtained >= 85 ? 'text-green-600' : s.marks_obtained >= 70 ? 'text-amber-600' : 'text-red-500'}`}>
                        {s.marks_obtained}/{s.total_marks}
                      </span>
                    </div>
                  ))}
                  {(performance.subjects || []).length > 3 && (
                    <Link to="/performance" className="text-xs text-primary-500 font-medium hover:underline block pt-1">
                      + {performance.subjects.length - 3} more subjects →
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-gray-400 text-sm text-center py-6">No performance data yet.</p>
            )}
          </div>
        )}
      </div>
      </FadeIn>
    </div>
  );
};

export default Dashboard;
