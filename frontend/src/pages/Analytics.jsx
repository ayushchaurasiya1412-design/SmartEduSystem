import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer
} from 'recharts';
import {
  Users, BookOpen, Briefcase, FileText, TrendingUp,
  IndianRupee, ClipboardList, MessageSquare, Award,
  CheckCircle2, Loader2, RefreshCw, Calendar
} from 'lucide-react';
import api from '../api/config';
import { FadeIn, FadeInGroup, ScaleIn } from '../utils/animations';

// ── colour palette ───────────────────────────────────────────
const PALETTE = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#6366f1','#ec4899'];
const PIE_COLORS = {
  Pending:   '#f59e0b', Partial:  '#3b82f6',  Paid:      '#10b981', Overdue:  '#ef4444',
  Shortlisted:'#10b981',Reviewed: '#3b82f6',  Rejected:  '#ef4444',
  Present:   '#10b981', Absent:   '#ef4444',   Late:      '#f59e0b', Excused:  '#8b5cf6',
  General:   '#3b82f6', Exam:     '#f59e0b',   Placement: '#10b981', Event:    '#8b5cf6',
  Admin:     '#8b5cf6', Mentor:   '#3b82f6',   Student:   '#10b981',
};

const fmt = (n) =>
  n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` :
  n >= 1000   ? `₹${(n / 1000).toFixed(1)}K`   : `₹${n}`;

// ── shared sub-components ────────────────────────────────────
const KpiCard = ({ icon, label, value, sub, bg, iconColor }) => (
  <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-all">
    <div className={`w-11 h-11 ${bg} rounded-xl flex items-center justify-center mb-3`}>
      <span className={iconColor}>{icon}</span>
    </div>
    <p className="text-2xl font-extrabold text-gray-900">{value}</p>
    <p className="text-sm font-semibold text-gray-600 mt-0.5">{label}</p>
    {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
  </div>
);

const ChartCard = ({ title, subtitle, children, span = 1 }) => (
  <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm p-5 ${span === 2 ? 'lg:col-span-2' : ''}`}>
    <div className="mb-4">
      <h3 className="text-base font-bold text-gray-900">{title}</h3>
      {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
    </div>
    {children}
  </div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-lg px-3 py-2 text-xs">
      {label && <p className="font-bold text-gray-700 mb-1">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="font-semibold">
          {p.name}: {typeof p.value === 'number' && p.name?.toLowerCase().includes('fee')
            ? fmt(p.value)
            : p.value}
        </p>
      ))}
    </div>
  );
};

const EmptyChart = ({ msg = 'No data yet' }) => (
  <div className="flex flex-col items-center justify-center h-40 text-gray-300">
    <TrendingUp size={32} className="mb-2 opacity-50" />
    <p className="text-sm font-medium">{msg}</p>
  </div>
);

// ════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ════════════════════════════════════════════════════════════════
const Analytics = () => {
  const { role } = useOutletContext();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    setLoading(true);
    api.get('/analytics')
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [refresh]);

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <Loader2 className="animate-spin text-primary-600" size={36} />
    </div>
  );

  if (!data) return (
    <div className="text-center py-20 text-gray-400">Failed to load analytics.</div>
  );

  const { kpis } = data;

  // ════════════════════════════════════════════════════════════════
  // RENDER
  // ════════════════════════════════════════════════════════════════
  return (
    <div className="space-y-7">

      {/* ── Header ────────────────────────────────────────────── */}
      <FadeIn>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="text-sm text-gray-400 mt-0.5">Live data from the database</p>
        </div>
        <button
          onClick={() => setRefresh(r => r + 1)}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-all shadow-sm"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* ── KPI Grid ──────────────────────────────────────────── */}
      </FadeIn>
      <FadeIn delay={80}>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <KpiCard icon={<Users size={20} />}      label="Total Users"      value={kpis.total_users}        sub={`${kpis.total_students} students · ${kpis.total_mentors} mentors`} bg="bg-purple-50"  iconColor="text-purple-600" />
        <KpiCard icon={<BookOpen size={20} />}   label="Courses"          value={kpis.total_courses}      sub={`${kpis.total_enrollments} enrollments`}  bg="bg-teal-50"    iconColor="text-teal-600" />
        <KpiCard icon={<Briefcase size={20} />}  label="Placements"       value={kpis.total_placements}   sub={`${kpis.total_applications} applications`} bg="bg-indigo-50"  iconColor="text-indigo-600" />
        <KpiCard icon={<FileText size={20} />}   label="Assignments"      value={kpis.total_assignments}  sub={`${kpis.graded_submissions}/${kpis.total_submissions} graded`} bg="bg-blue-50" iconColor="text-blue-600" />
        <KpiCard icon={<IndianRupee size={20} />} label="Fees Collected"  value={fmt(kpis.total_fees_collected)} sub={`${fmt(kpis.total_fees_pending)} pending`} bg="bg-green-50" iconColor="text-green-600" />
      </div>

      {/* ── Row 1: Course Enrollments + Role Distribution ─────── */}
      </FadeIn>
      <FadeIn delay={140}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Course enrollments bar chart */}
        <ChartCard title="Course Enrollments" subtitle="Students enrolled per course" span={2}>
          {data.course_enrollment.length === 0 ? <EmptyChart /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.course_enrollment} margin={{ top: 4, right: 8, left: -20, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-30} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="enrollments" name="Enrollments" radius={[6,6,0,0]} fill="#3b82f6" />
                <Bar dataKey="avg_progress" name="Avg Progress %" radius={[6,6,0,0]} fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Role distribution pie */}
        <ChartCard title="User Roles" subtitle="Distribution by role">
          {data.role_distribution.length === 0 ? <EmptyChart /> : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={data.role_distribution} dataKey="value" nameKey="name"
                  cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {data.role_distribution.map((entry, i) => (
                    <Cell key={i} fill={PIE_COLORS[entry.name] || PALETTE[i % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* ── Row 2: Applications by Status + Per Placement ─────── */}
      </FadeIn>
      <FadeIn delay={0}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Application status pie */}
        <ChartCard title="Application Status" subtitle="All placement applications">
          {data.app_status_data.length === 0 ? <EmptyChart msg="No applications yet" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={data.app_status_data} dataKey="value" nameKey="name"
                  cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}>
                  {data.app_status_data.map((entry, i) => (
                    <Cell key={i} fill={PIE_COLORS[entry.name] || PALETTE[i % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Applications per company bar */}
        <ChartCard title="Applications per Company" subtitle="Top placement drives" span={2}>
          {data.app_per_placement.length === 0 ? <EmptyChart msg="No applications yet" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.app_per_placement} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={100} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="applications" name="Applications" radius={[0,6,6,0]}>
                  {data.app_per_placement.map((_, i) => (
                    <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* ── Row 3: Attendance Pie + Attendance by Subject ─────── */}
      </FadeIn>
      <FadeIn delay={0}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Attendance pie */}
        <ChartCard title="Attendance Overview" subtitle="Present / Absent / Late">
          {data.att_pie.length === 0 ? <EmptyChart msg="No attendance records yet" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={data.att_pie} dataKey="value" nameKey="name"
                  cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}
                  label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                >
                  {data.att_pie.map((entry, i) => (
                    <Cell key={i} fill={PIE_COLORS[entry.name] || PALETTE[i % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Attendance rate by subject stacked bar */}
        <ChartCard title="Attendance by Subject" subtitle="Present · Absent · Late counts" span={2}>
          {data.att_by_subject.length === 0 ? <EmptyChart msg="No attendance records yet" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.att_by_subject} margin={{ top: 4, right: 8, left: -20, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="subject" tick={{ fontSize: 10 }} angle={-30} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="present" name="Present" stackId="a" fill="#10b981" />
                <Bar dataKey="late"    name="Late"    stackId="a" fill="#f59e0b" />
                <Bar dataKey="absent"  name="Absent"  stackId="a" fill="#ef4444" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* ── Row 4: Performance + Assignment Grades ────────────── */}
      </FadeIn>
      <FadeIn delay={0}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Performance by subject radar / bar */}
        <ChartCard title="Avg Performance by Subject" subtitle="Score % across all students">
          {data.perf_by_subject.length === 0 ? <EmptyChart msg="No performance records yet" /> : (
            <ResponsiveContainer width="100%" height={240}>
              <RadarChart data={data.perf_by_subject}>
                <PolarGrid stroke="#e5e7eb" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10 }} />
                <Radar name="Avg Score %" dataKey="avg_score" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.25} />
                <Tooltip content={<CustomTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Assignment grades bar */}
        <ChartCard title="Assignment Avg Grades" subtitle="Average score % per assignment">
          {data.assignment_grades.filter(a => a.avg_pct > 0).length === 0 ? (
            <EmptyChart msg="No graded assignments yet" />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.assignment_grades} margin={{ top: 4, right: 8, left: -20, bottom: 50 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-35} textAnchor="end" interval={0} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="avg_pct" name="Avg Score %" radius={[6,6,0,0]}>
                  {data.assignment_grades.map((entry, i) => (
                    <Cell key={i}
                      fill={entry.avg_pct >= 75 ? '#10b981' : entry.avg_pct >= 50 ? '#f59e0b' : '#ef4444'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* ── Row 5: Fee Collection + Notice Categories ─────────── */}
      </FadeIn>
      <FadeIn delay={0}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Fee collection grouped bar */}
        <ChartCard title="Fee Collection by Type" subtitle="Due vs collected (₹)" span={2}>
          {data.fee_type_data.length === 0 ? <EmptyChart msg="No fee records yet" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.fee_type_data} margin={{ top: 4, right: 8, left: 10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={v => fmt(v).replace('₹','')} tick={{ fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="due"       name="Total Due"   radius={[6,6,0,0]} fill="#94a3b8" />
                <Bar dataKey="collected" name="Collected"   radius={[6,6,0,0]} fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Notice category pie */}
        <ChartCard title="Notices by Category" subtitle="Distribution of notice types">
          {data.notice_pie.length === 0 ? <EmptyChart msg="No notices yet" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={data.notice_pie} dataKey="value" nameKey="name"
                  cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3}
                  label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {data.notice_pie.map((entry, i) => (
                    <Cell key={i} fill={PIE_COLORS[entry.name] || PALETTE[i % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* ── Row 6: Summary text cards ─────────────────────────── */}
      </FadeIn>
      <FadeIn delay={0}>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { icon: <CheckCircle2 size={18} className="text-green-600" />, bg: 'bg-green-50', label: 'Graded Submissions', value: `${kpis.graded_submissions} / ${kpis.total_submissions}` },
          { icon: <Calendar size={18} className="text-blue-600" />,      bg: 'bg-blue-50',  label: 'Notices Posted',    value: kpis.total_notices },
          { icon: <MessageSquare size={18} className="text-purple-600"/>, bg: 'bg-purple-50',label: 'Unread Messages',   value: kpis.unread_messages },
          { icon: <Award size={18} className="text-amber-600" />,        bg: 'bg-amber-50', label: 'Placement Drives',  value: kpis.total_placements },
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
      </FadeIn>

    </div>
  );
};

export default Analytics;
