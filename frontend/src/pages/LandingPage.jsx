import React, { useState, useEffect, useRef } from 'react';
import {
  GraduationCap, Menu, X, ChevronRight, Shield, Users, BookOpen,
  BarChart2, Bell, Briefcase, CheckCircle, ArrowRight, Globe, Zap, Lock,
  TrendingUp, Award, MessageSquare, ChevronDown, ChevronUp,
  ArrowUp, Play, FileText, Clock, Smartphone, Wifi,
  UserCheck, PieChart, CalendarDays, ClipboardList, Upload, Search,
  IndianRupee, PenSquare, Download, CalendarRange, User, Database, Layers,
  Sparkles, Star
} from 'lucide-react';

/* ─── Animated counter hook ─────────────────────────────────── */
function useCounter(target, duration = 1800, active = false) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!active) return;
    let start = 0;
    const step = Math.ceil(target / (duration / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(start);
    }, 16);
    return () => clearInterval(timer);
  }, [active, target, duration]);
  return count;
}

/* ─── Intersection observer hook ───────────────────────────── */
function useInView(threshold = 0.15) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setInView(true); },
      { threshold }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, inView];
}

/* ─── Single animated stat ──────────────────────────────────── */
function AnimatedStat({ target, suffix = '', label, icon: Icon, active }) {
  const count = useCounter(target, 1800, active);
  return (
    <div className="text-center text-white">
      <div className="flex items-center justify-center mb-1">
        <Icon size={20} className="text-white/60 mr-2" />
        <span className="text-4xl font-extrabold tabular-nums">{count}{suffix}</span>
      </div>
      <p className="text-white/70 text-sm font-medium">{label}</p>
    </div>
  );
}

/* ─── Fade-in wrapper ───────────────────────────────────────── */
function FadeIn({ children, delay = 0, direction = 'up', className = '' }) {
  const [ref, inView] = useInView(0.1);
  const transforms = {
    up:    'translateY(32px)',
    down:  'translateY(-32px)',
    left:  'translateX(32px)',
    right: 'translateX(-32px)',
    none:  'none',
  };
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity:    inView ? 1 : 0,
        transform:  inView ? 'none' : transforms[direction],
        transition: `opacity 0.6s ease ${delay}ms, transform 0.6s ease ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

const features = [
  { icon: Shield,        title: 'Admin Control',          desc: 'Full system control — manage users, roles, settings and analytics from one powerful dashboard.',          bg: 'bg-violet-50',  iconColor: 'text-violet-600' },
  { icon: Users,         title: 'User Management',         desc: 'Add, edit, search and filter users by role with gradient avatars and demo account protection.',           bg: 'bg-blue-50',    iconColor: 'text-blue-600' },
  { icon: BarChart2,     title: 'Analytics Dashboard',     desc: '9 interactive charts — enrollment trends, attendance, grades, fee collection and placement stats.',       bg: 'bg-indigo-50',  iconColor: 'text-indigo-600' },
  { icon: PenSquare,     title: 'Assignments & Grading',   desc: 'Create assignments, students submit with notes, mentors grade and provide written feedback.',             bg: 'bg-orange-50',  iconColor: 'text-orange-600' },
  { icon: TrendingUp,    title: 'Performance Analysis',    desc: 'Per-student marks entry, radar charts, subject breakdowns and monthly score timeline.',                   bg: 'bg-rose-50',    iconColor: 'text-rose-600' },
  { icon: CalendarDays,  title: 'Attendance Tracker',      desc: 'Mark attendance by subject, filter records, view per-subject summary with percentage rates.',             bg: 'bg-green-50',   iconColor: 'text-green-600' },
  { icon: IndianRupee,   title: 'Fee Management',          desc: 'Create fee records, record payments, track balances. Auto status: Pending / Partial / Paid / Overdue.',   bg: 'bg-emerald-50', iconColor: 'text-emerald-600' },
  { icon: CalendarRange, title: 'Class Timetable',         desc: 'Weekly grid + day view. Add classes with time, instructor, room. Conflict detection built-in.',            bg: 'bg-cyan-50',    iconColor: 'text-cyan-600' },
  { icon: Briefcase,     title: 'Placement Hub',           desc: 'Browse opportunities, upload PDF resumes and track application status in real time.',                     bg: 'bg-purple-50',  iconColor: 'text-purple-600' },
  { icon: Bell,          title: 'Notice Board',            desc: 'Post notices with file attachments (PDF/image). Category filters, search and full detail modal.',         bg: 'bg-yellow-50',  iconColor: 'text-yellow-600' },
  { icon: MessageSquare, title: 'Messaging',               desc: 'Built-in inbox and sent folder. Unread badge refreshes every 15 seconds automatically.',                  bg: 'bg-sky-50',     iconColor: 'text-sky-600' },
  { icon: Download,      title: 'PDF Export',              desc: 'Download branded PDFs for performance, fee statements, attendance sheets and timetable.',                  bg: 'bg-pink-50',    iconColor: 'text-pink-600' },
  { icon: User,          title: 'Profile Page',            desc: 'Edit name, department, phone, bio, LinkedIn and GitHub. Change password with strength meter.',            bg: 'bg-slate-50',   iconColor: 'text-slate-600' },
  { icon: BookOpen,      title: 'Courses & Enrollments',   desc: 'Create courses, enroll students and track progress per enrollment with visual progress bars.',            bg: 'bg-teal-50',    iconColor: 'text-teal-600' },
  { icon: Lock,          title: 'Secure Auth',             desc: 'bcrypt password hashing + JWT tokens. Auto-logout on token expiry. Demo accounts protected.',             bg: 'bg-red-50',     iconColor: 'text-red-600' },
  { icon: Database,      title: 'SQLite Database',         desc: 'All data persists across server restarts. Real relational DB with proper foreign keys and migrations.',   bg: 'bg-fuchsia-50', iconColor: 'text-fuchsia-600' },
  { icon: FileText,      title: 'Applications',            desc: 'Students apply to placements; mentors review, shortlist or reject with full status tracking.',            bg: 'bg-lime-50',    iconColor: 'text-lime-600' },
];

const steps = [
  { num: '01', title: 'Choose Your Role',  desc: 'Select Admin, Mentor or Student portal. Use the Demo Login button for instant one-click access.',    icon: UserCheck, color: 'from-violet-500 to-purple-600', shadow: 'shadow-violet-200' },
  { num: '02', title: 'Create Account',    desc: 'Register with your name, email and password. Data persists in SQLite — no loss on server restart.', icon: FileText,  color: 'from-blue-500 to-indigo-600',   shadow: 'shadow-blue-200' },
  { num: '03', title: 'Start Using',       desc: 'Access your dashboard with all 17 features ready. Export PDFs, manage fees, grade assignments.',     icon: Zap,       color: 'from-emerald-500 to-teal-600',  shadow: 'shadow-emerald-200' },
];

const testimonials = [
  { name: 'Priya Sharma',   role: 'Student',       avatar: 'P', text: 'SmartEdu made it so easy to track my progress and apply for placements. The dashboard is clean and intuitive!',      rating: 5, color: 'from-violet-500 to-purple-500' },
  { name: 'Dr. Rahul Verma',role: 'Mentor',        avatar: 'R', text: 'Managing assignments, grading and sending feedback has never been simpler. Great platform for educators.',             rating: 5, color: 'from-blue-500 to-indigo-500' },
  { name: 'Sneha Patel',    role: 'Student',       avatar: 'S', text: 'The fee management page is amazing. I can see exactly what I owe, what I have paid and the remaining balance!',       rating: 5, color: 'from-emerald-500 to-teal-500' },
  { name: 'Admin Team',     role: 'Administrator', avatar: 'A', text: 'Full control with real-time analytics and 9 charts. The PDF export feature saves us hours every week.',               rating: 5, color: 'from-orange-500 to-amber-500' },
  { name: 'Arjun Mehta',    role: 'Mentor',        avatar: 'A', text: 'The timetable with conflict detection is brilliant. No more double-booking classes. Highly recommend SmartEdu.',     rating: 5, color: 'from-pink-500 to-rose-500' },
  { name: 'Kavya Singh',    role: 'Student',       avatar: 'K', text: 'I love how I can download my attendance report and performance analysis as a PDF. Very professional!',                rating: 5, color: 'from-cyan-500 to-sky-500' },
];

const faqs = [
  { q: 'Is SmartEdu free to use?',                        a: 'Yes! SmartEdu is completely free for all users — admins, mentors and students. Create your account and start instantly.' },
  { q: 'How do I log in for the first time?',             a: 'Click "Get Started", select your role and use the Demo Login button for instant one-click access with pre-filled credentials.' },
  { q: 'Is my data saved permanently?',                   a: 'Yes. SmartEdu uses SQLite — all users, courses, assignments, fees and messages persist across server restarts.' },
  { q: 'Can I access it on my phone?',                    a: 'Absolutely! SmartEdu is fully mobile-responsive and works on any device using your browser.' },
  { q: 'Can I export reports as PDF?',                    a: 'Yes! Performance reports, fee statements, attendance sheets, timetables and assignment reports export as branded PDFs.' },
  { q: 'How does the fee management work?',               a: 'Admins create fee records per student, record payments (Online / Cash / Cheque / DD) and the system auto-calculates status.' },
  { q: 'Is there conflict detection in the timetable?',   a: 'Yes — the backend blocks overlapping time slots on the same day and shows exactly which class conflicts.' },
  { q: 'What roles are available?',                       a: 'Three roles: Administrator (full control), Mentor (guide students, grade assignments) and Student (courses, placements, progress).' },
];

const comparison = [
  { feature: 'Student Portal',        us: true,  basic: true,  manual: false },
  { feature: 'Mentor Dashboard',      us: true,  basic: false, manual: false },
  { feature: 'Admin Control Panel',   us: true,  basic: false, manual: false },
  { feature: 'SQLite Database',       us: true,  basic: false, manual: false },
  { feature: 'Performance Analytics', us: true,  basic: false, manual: false },
  { feature: 'Fee Management',        us: true,  basic: false, manual: false },
  { feature: 'Assignments & Grading', us: true,  basic: false, manual: false },
  { feature: 'Class Timetable',       us: true,  basic: false, manual: false },
  { feature: 'Placement Hub',         us: true,  basic: true,  manual: false },
  { feature: 'PDF Export',            us: true,  basic: false, manual: false },
  { feature: 'JWT + bcrypt Auth',     us: true,  basic: false, manual: false },
  { feature: 'Notice Board',          us: true,  basic: true,  manual: true  },
  { feature: 'Built-in Messaging',    us: true,  basic: false, manual: false },
  { feature: 'Free to Use',           us: true,  basic: true,  manual: true  },
];

const ticker = [
  '🎓 17 Features Built', '📊 9 Analytics Charts', '💼 Placement Hub', '📄 PDF Export',
  '🗓️ Class Timetable', '💰 Fee Management', '📝 Assignments & Grading', '🔒 JWT + bcrypt',
  '📢 Notice File Upload', '📱 Mobile Friendly', '⚡ SQLite Database', '💬 Built-in Messaging',
];

const NAV_LINKS = [['#features','Features'],['#how-it-works','How It Works'],['#compare','Compare'],['#testimonials','Reviews'],['#faq','FAQ']];

// ════════════════════════════════════════════════════════════════
const LandingPage = ({ onGetStarted }) => {
  const [menuOpen,  setMenuOpen]  = useState(false);
  const [scrolled,  setScrolled]  = useState(false);
  const [showTop,   setShowTop]   = useState(false);
  const [faqOpen,   setFaqOpen]   = useState(null);
  const [statsRef,  statsInView]  = useInView(0.3);
  const [heroRef,   heroInView]   = useInView(0.1);

  useEffect(() => {
    const fn = () => { setScrolled(window.scrollY > 20); setShowTop(window.scrollY > 500); };
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  return (
    <div className="min-h-screen bg-white font-sans overflow-x-hidden">

      {/* ══ NAVBAR ══════════════════════════════════════════════ */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300
        ${scrolled ? 'bg-white/95 backdrop-blur-md shadow-md shadow-gray-100' : 'bg-transparent'}`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-gradient-to-br from-violet-600 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-violet-200 hover:scale-110 transition-transform">
                <GraduationCap size={20} className="text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">SmartEdu</span>
            </div>
            <div className="hidden md:flex items-center gap-7">
              {NAV_LINKS.map(([href, label]) => (
                <a key={href} href={href}
                  className="text-sm font-medium text-gray-600 hover:text-violet-600 transition-colors relative after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 hover:after:w-full after:bg-violet-600 after:transition-all after:duration-300">
                  {label}
                </a>
              ))}
            </div>
            <div className="hidden md:flex items-center gap-3">
              <button onClick={onGetStarted} className="text-sm font-semibold text-gray-700 hover:text-violet-600 transition-colors px-3 py-2">Sign In</button>
              <button onClick={onGetStarted}
                className="text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 rounded-xl hover:opacity-90 hover:scale-105 transition-all shadow-lg shadow-violet-200 flex items-center gap-1.5">
                Get Started <ChevronRight size={14} />
              </button>
            </div>
            <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100">
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="md:hidden bg-white border-t border-gray-100 px-4 py-4 space-y-1 shadow-lg animate-[slideDown_0.2s_ease]">
            {NAV_LINKS.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setMenuOpen(false)}
                className="block text-sm font-medium text-gray-700 py-2.5 border-b border-gray-50">{label}</a>
            ))}
            <button onClick={onGetStarted} className="w-full mt-2 text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-blue-600 py-3 rounded-xl hover:opacity-90">Get Started</button>
          </div>
        )}
      </nav>

      {/* ══ ANNOUNCEMENT BANNER ══════════════════════════════════ */}
      <div className="bg-gradient-to-r from-violet-600 to-blue-600 text-white text-center text-xs font-semibold py-2.5 px-4 pt-16">
        🎉 SmartEdu is completely free — 17 features, SQLite database, PDF export and JWT security!
        <button onClick={onGetStarted} className="ml-3 underline underline-offset-2 hover:no-underline transition-all">Get Started →</button>
      </div>

      {/* ══ HERO ════════════════════════════════════════════════ */}
      <section ref={heroRef} className="relative pt-16 pb-20 md:pt-24 md:pb-28 overflow-hidden">
        {/* Background blobs — animated */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-violet-100/60 rounded-full blur-3xl -translate-y-1/2 animate-[pulse_8s_ease-in-out_infinite]" />
          <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-blue-100/50 rounded-full blur-3xl translate-y-1/3 animate-[pulse_10s_ease-in-out_infinite_2s]" />
          <div className="absolute top-1/3 left-0 w-[300px] h-[300px] bg-emerald-100/30 rounded-full blur-3xl animate-[pulse_12s_ease-in-out_infinite_4s]" />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16">

            {/* Left copy */}
            <div className="flex-1 text-center lg:text-left">
              <FadeIn delay={0}>
                <div className="inline-flex items-center gap-2 bg-violet-50 border border-violet-200 text-violet-700 text-xs font-semibold px-4 py-1.5 rounded-full mb-6">
                  <Sparkles size={12} /> 17 Features · SQLite DB · JWT Auth · PDF Export
                </div>
              </FadeIn>

              <FadeIn delay={100}>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-gray-900 leading-tight tracking-tight mb-6">
                  Manage Your<br />
                  <span className="bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent">
                    Education System
                  </span><br />
                  Smartly
                </h1>
              </FadeIn>

              <FadeIn delay={200}>
                <p className="text-gray-500 text-base md:text-lg leading-relaxed mb-8 max-w-xl mx-auto lg:mx-0">
                  An all-in-one platform for admins, mentors and students. Courses, fees, attendance, assignments, placements — one place, real data, real database.
                </p>
              </FadeIn>

              <FadeIn delay={300}>
                <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
                  <button onClick={onGetStarted}
                    className="flex items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-blue-600 text-white font-semibold px-8 py-3.5 rounded-2xl hover:opacity-90 hover:scale-105 shadow-xl shadow-violet-200 text-sm transition-all">
                    Get Started Free <ArrowRight size={16} />
                  </button>
                  <a href="#features"
                    className="flex items-center justify-center gap-2 bg-white border-2 border-gray-200 text-gray-700 font-semibold px-8 py-3.5 rounded-2xl hover:border-violet-300 hover:text-violet-600 transition-all text-sm">
                    Explore Features
                  </a>
                </div>
              </FadeIn>

              <FadeIn delay={400}>
                <div className="flex items-center gap-5 mt-8 justify-center lg:justify-start flex-wrap">
                  {[
                    { icon: <CheckCircle size={13} className="text-green-500" />, label: 'Free to Use' },
                    { icon: <Lock size={13} className="text-blue-500" />, label: 'JWT Secured' },
                    { icon: <Database size={13} className="text-violet-500" />, label: 'SQLite DB' },
                    { icon: <Download size={13} className="text-emerald-500" />, label: 'PDF Export' },
                  ].map(b => (
                    <div key={b.label} className="flex items-center gap-1.5 text-xs text-gray-500 font-medium">
                      {b.icon} {b.label}
                    </div>
                  ))}
                </div>
              </FadeIn>
            </div>

            {/* Right — Dashboard card */}
            <FadeIn delay={200} direction="left" className="flex-1 w-full max-w-lg">
              <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-r from-violet-400 to-blue-400 rounded-3xl blur-2xl opacity-20 group-hover:opacity-30 transition-opacity scale-105" />
                <div className="relative bg-gradient-to-br from-violet-600 to-blue-600 rounded-3xl p-[3px] shadow-2xl shadow-violet-200/60 hover:shadow-violet-300/60 transition-shadow">
                  <div className="bg-white rounded-[22px] p-6">
                    <div className="flex items-center justify-between mb-5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-gradient-to-br from-violet-600 to-blue-600 rounded-lg flex items-center justify-center">
                          <GraduationCap size={14} className="text-white" />
                        </div>
                        <span className="font-bold text-gray-800 text-sm">SmartEdu Dashboard</span>
                      </div>
                      <div className="flex gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                        <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                        <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      {[{ l:'Students',v:'248',c:'bg-violet-50 text-violet-700'},{ l:'Courses',v:'12',c:'bg-blue-50 text-blue-700'},{ l:'Placed',v:'87%',c:'bg-emerald-50 text-emerald-700'}].map(s=>(
                        <div key={s.l} className={`${s.c} rounded-xl p-3 text-center hover:scale-105 transition-transform cursor-default`}>
                          <div className="font-bold text-lg">{s.v}</div>
                          <div className="text-[10px] font-medium opacity-80">{s.l}</div>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-2.5 mb-4">
                      {[{l:'Data Structures',p:82,c:'bg-violet-500'},{l:'Web Development',p:76,c:'bg-blue-500'},{l:'Machine Learning',p:91,c:'bg-emerald-500'}].map(b=>(
                        <div key={b.l}>
                          <div className="flex justify-between text-xs text-gray-500 mb-1"><span>{b.l}</span><span>{b.p}%</span></div>
                          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div className={`h-full ${b.c} rounded-full transition-all duration-1000`} style={{width:`${heroInView ? b.p : 0}%`}} />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      {[{ l:'Fees Due',v:'₹95K',c:'bg-red-50 text-red-600'},{ l:'Collected',v:'₹22K',c:'bg-green-50 text-green-700'},{ l:'Pending',v:'₹73K',c:'bg-amber-50 text-amber-700'}].map(s=>(
                        <div key={s.l} className={`${s.c} rounded-xl p-2.5 text-center`}>
                          <div className="font-bold text-sm">{s.v}</div>
                          <div className="text-[9px] font-medium opacity-70">{s.l}</div>
                        </div>
                      ))}
                    </div>
                    <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                      <div className="flex -space-x-2">
                        {['from-violet-400 to-purple-500','from-blue-400 to-indigo-500','from-emerald-400 to-teal-500','from-orange-400 to-amber-500'].map((g,i)=>(
                          <div key={i} className={`w-7 h-7 rounded-full bg-gradient-to-br ${g} border-2 border-white flex items-center justify-center text-white text-[10px] font-bold`}>S</div>
                        ))}
                      </div>
                      <span className="text-xs text-gray-400 font-medium">+244 active users</span>
                    </div>
                  </div>
                </div>
                {/* Floating badges */}
                <div className="absolute -top-4 -right-4 bg-white rounded-2xl shadow-xl px-3 py-2 flex items-center gap-2 text-xs font-semibold text-gray-700 border border-gray-100 animate-[float_3s_ease-in-out_infinite]">
                  <Award size={13} className="text-amber-500" /> Top Performer
                </div>
                <div className="absolute -bottom-4 -left-4 bg-white rounded-2xl shadow-xl px-3 py-2 flex items-center gap-2 text-xs font-semibold text-gray-700 border border-gray-100 animate-[float_3s_ease-in-out_infinite_1.5s]">
                  <Download size={13} className="text-violet-500" /> PDF Ready
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* ══ TICKER ══════════════════════════════════════════════ */}
      <div className="bg-violet-50 border-y border-violet-100 py-3 overflow-hidden">
        <div className="flex whitespace-nowrap" style={{ animation: 'marquee 40s linear infinite' }}>
          {[...ticker, ...ticker].map((item, i) => (
            <span key={i} className="inline-flex items-center gap-2 mx-8 text-sm font-semibold text-violet-700">
              <span className="w-1.5 h-1.5 rounded-full bg-violet-400 flex-shrink-0" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* ══ STATS ═══════════════════════════════════════════════ */}
      <section ref={statsRef} className="py-14 bg-gradient-to-r from-violet-600 via-blue-600 to-indigo-600">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <AnimatedStat target={17}  suffix="+"  label="Features Built"    icon={Layers}    active={statsInView} />
            <AnimatedStat target={500} suffix="+"  label="Students Supported" icon={Users}    active={statsInView} />
            <AnimatedStat target={87}  suffix="%"  label="Placement Rate"    icon={Briefcase} active={statsInView} />
            <AnimatedStat target={50}  suffix="+"  label="API Endpoints"     icon={Globe}     active={statsInView} />
          </div>
        </div>
      </section>

      {/* ══ FEATURES ════════════════════════════════════════════ */}
      <section id="features" className="py-20 md:py-28 bg-gray-50/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center mb-14">
              <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold px-4 py-1.5 rounded-full mb-4">
                <Zap size={12} /> 17 Powerful Features
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">Everything You Need to Manage Education</h2>
              <p className="text-gray-500 text-base max-w-xl mx-auto">From administration to student progress — SmartEdu covers every aspect of your institution.</p>
            </div>
          </FadeIn>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <FadeIn key={f.title} delay={(i % 3) * 80} direction="up">
                  <div className="bg-white rounded-2xl p-6 border border-gray-100 hover:shadow-xl hover:-translate-y-2 transition-all duration-300 group cursor-default h-full">
                    <div className={`inline-flex items-center justify-center w-12 h-12 ${f.bg} rounded-2xl mb-4 group-hover:scale-110 transition-transform duration-300`}>
                      <Icon size={22} className={f.iconColor} />
                    </div>
                    <h3 className="font-bold text-gray-900 text-lg mb-2 group-hover:text-violet-600 transition-colors">{f.title}</h3>
                    <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
                  </div>
                </FadeIn>
              );
            })}
          </div>
        </div>
      </section>

      {/* ══ HOW IT WORKS ════════════════════════════════════════ */}
      <section id="how-it-works" className="py-20 md:py-28 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center mb-14">
              <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold px-4 py-1.5 rounded-full mb-4">
                <CheckCircle size={12} /> Simple Process
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">Get Started in 3 Easy Steps</h2>
              <p className="text-gray-500 text-base max-w-xl mx-auto">Demo data pre-loaded. No configuration needed. Start exploring immediately.</p>
            </div>
          </FadeIn>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            <div className="hidden md:block absolute top-10 left-[28%] right-[28%] h-0.5 bg-gradient-to-r from-violet-200 via-blue-200 to-emerald-200" />
            {steps.map((s, i) => {
              const Icon = s.icon;
              return (
                <FadeIn key={s.num} delay={i * 120} direction="up">
                  <div className="relative text-center group">
                    <div className={`inline-flex items-center justify-center w-20 h-20 rounded-3xl font-extrabold text-xl mb-5 shadow-xl bg-gradient-to-br ${s.color} text-white ${s.shadow} group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}>
                      <Icon size={28} />
                    </div>
                    <div className="absolute top-6 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-white border-2 border-gray-200 flex items-center justify-center text-[10px] font-bold text-gray-500 -mt-8">{s.num}</div>
                    <h3 className="font-bold text-gray-900 text-lg mb-2">{s.title}</h3>
                    <p className="text-gray-500 text-sm leading-relaxed">{s.desc}</p>
                  </div>
                </FadeIn>
              );
            })}
          </div>

          <FadeIn delay={400}>
            <div className="text-center mt-12">
              <button onClick={onGetStarted}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-violet-600 to-blue-600 text-white font-semibold px-8 py-3.5 rounded-2xl hover:opacity-90 hover:scale-105 shadow-xl shadow-violet-200 text-sm transition-all">
                Create Your Account <ArrowRight size={16} />
              </button>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ══ WHO IS IT FOR ════════════════════════════════════════ */}
      <section className="py-20 md:py-28 bg-gradient-to-br from-slate-50 to-blue-50/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center mb-14">
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">Who Is It For?</h2>
              <p className="text-gray-500 text-base max-w-xl mx-auto">SmartEdu serves three user types, each with a dedicated portal and tailored features.</p>
            </div>
          </FadeIn>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { emoji:'🛡️', title:'Administrators', desc:'Oversee the entire system. Manage users, analyze data, post notices and control all settings.', color:'from-violet-500 to-purple-600', items:['User Management (CRUD)','Analytics Dashboard (9 charts)','Fee Management','Notice File Upload','Application Review','Full System Reports'] },
              { emoji:'👨‍🏫', title:'Mentors', desc:'Guide students through their journey. Create assignments, grade submissions and track performance.', color:'from-blue-500 to-indigo-600', items:['Create & Grade Assignments','Mark Attendance','Enter Student Marks','View Analytics','Send Messages','Export PDF Reports'] },
              { emoji:'🎓', title:'Students', desc:'Focus on learning and career growth. Access courses, placements and monitor your own progress.', color:'from-emerald-500 to-teal-600', items:['Submit Assignments','Performance Charts','Browse Placements','View Fee Statements','Class Timetable','Download PDF Reports'] },
            ].map((r, i) => (
              <FadeIn key={r.title} delay={i * 100} direction="up">
                <div className="bg-white rounded-3xl overflow-hidden border border-gray-100 hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 group">
                  <div className={`h-2 bg-gradient-to-r ${r.color}`} />
                  <div className="p-7">
                    <div className="text-5xl mb-4 group-hover:scale-110 transition-transform duration-300">{r.emoji}</div>
                    <h3 className="font-bold text-gray-900 text-xl mb-2">{r.title}</h3>
                    <p className="text-gray-500 text-sm mb-5 leading-relaxed">{r.desc}</p>
                    <ul className="space-y-2 mb-6">
                      {r.items.map(item => (
                        <li key={item} className="flex items-center gap-2 text-sm text-gray-600">
                          <CheckCircle size={14} className="text-green-500 flex-shrink-0" />{item}
                        </li>
                      ))}
                    </ul>
                    <button onClick={onGetStarted}
                      className={`w-full py-2.5 bg-gradient-to-r ${r.color} text-white text-sm font-semibold rounded-xl hover:opacity-90 hover:scale-[1.02] transition-all shadow-md`}>
                      Get Started
                    </button>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ══ COMPARISON ══════════════════════════════════════════ */}
      <section id="compare" className="py-20 md:py-28 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center mb-14">
              <div className="inline-flex items-center gap-2 bg-violet-50 border border-violet-200 text-violet-700 text-xs font-semibold px-4 py-1.5 rounded-full mb-4">
                <PieChart size={12} /> Why SmartEdu?
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">SmartEdu vs The Alternatives</h2>
              <p className="text-gray-500 text-base max-w-xl mx-auto">See how SmartEdu stacks up against basic systems and manual processes.</p>
            </div>
          </FadeIn>

          <FadeIn direction="up">
            <div className="rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
              <div className="grid grid-cols-4 bg-gray-50 border-b border-gray-200">
                <div className="p-4 font-semibold text-gray-500 text-sm">Feature</div>
                <div className="p-4 text-center">
                  <div className="inline-flex items-center gap-1.5 bg-gradient-to-r from-violet-600 to-blue-600 text-white text-xs font-bold px-3 py-1.5 rounded-full">
                    <GraduationCap size={12} /> SmartEdu
                  </div>
                </div>
                <div className="p-4 text-center font-semibold text-gray-500 text-sm">Basic System</div>
                <div className="p-4 text-center font-semibold text-gray-500 text-sm">Manual Process</div>
              </div>
              {comparison.map((row, i) => (
                <div key={row.feature} className={`grid grid-cols-4 border-b border-gray-100 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'} hover:bg-violet-50/30 transition-colors`}>
                  <div className="p-4 text-sm font-medium text-gray-700">{row.feature}</div>
                  <div className="p-4 flex justify-center items-center">
                    {row.us ? <CheckCircle size={18} className="text-green-500" /> : <X size={18} className="text-red-400" />}
                  </div>
                  <div className="p-4 flex justify-center items-center">
                    {row.basic ? <CheckCircle size={18} className="text-green-500" /> : <X size={18} className="text-red-400" />}
                  </div>
                  <div className="p-4 flex justify-center items-center">
                    {row.manual ? <CheckCircle size={18} className="text-green-500" /> : <X size={18} className="text-red-400" />}
                  </div>
                </div>
              ))}
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ══ TESTIMONIALS ════════════════════════════════════════ */}
      <section id="testimonials" className="py-20 md:py-28 bg-gray-50/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center mb-14">
              <div className="inline-flex items-center gap-2 bg-pink-50 border border-pink-200 text-pink-700 text-xs font-semibold px-4 py-1.5 rounded-full mb-4">
                <Star size={12} /> User Reviews
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">Loved by Students &amp; Educators</h2>
              <p className="text-gray-500 text-base max-w-xl mx-auto">See what users say about SmartEdu.</p>
            </div>
          </FadeIn>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <FadeIn key={i} delay={(i % 3) * 80} direction="up">
                <div className="bg-white rounded-2xl p-6 border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
                  <div className="flex gap-1 mb-4">
                    {Array.from({length:t.rating}).map((_,j)=>(
                      <Star key={j} size={14} className="text-amber-400 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-gray-600 text-sm leading-relaxed mb-5 italic">"{t.text}"</p>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${t.color} flex items-center justify-center text-white font-bold text-sm`}>
                      {t.avatar}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{t.name}</p>
                      <p className="text-xs text-gray-400">{t.role}</p>
                    </div>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ══ FAQ ═════════════════════════════════════════════════ */}
      <section id="faq" className="py-20 md:py-28 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center mb-14">
              <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold px-4 py-1.5 rounded-full mb-4">
                ❓ Common Questions
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">Frequently Asked Questions</h2>
              <p className="text-gray-500 text-base">Everything you need to know about SmartEdu.</p>
            </div>
          </FadeIn>

          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <FadeIn key={i} delay={i * 40}>
                <div className={`bg-white rounded-2xl border transition-all duration-200 overflow-hidden ${faqOpen === i ? 'border-violet-200 shadow-md' : 'border-gray-100 shadow-sm hover:border-violet-100'}`}>
                  <button onClick={() => setFaqOpen(faqOpen === i ? null : i)}
                    className="w-full flex items-center justify-between px-6 py-4 text-left gap-4">
                    <span className="font-bold text-gray-900 text-sm">{faq.q}</span>
                    <span className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 ${faqOpen === i ? 'bg-violet-100 text-violet-600 rotate-180' : 'bg-gray-100 text-gray-400'}`}>
                      <ChevronDown size={14} />
                    </span>
                  </button>
                  {faqOpen === i && (
                    <div className="px-6 pb-5 animate-[fadeIn_0.2s_ease]">
                      <p className="text-gray-500 text-sm leading-relaxed">{faq.a}</p>
                    </div>
                  )}
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ══ FINAL CTA ═══════════════════════════════════════════ */}
      <section className="py-20 md:py-28 bg-gradient-to-br from-violet-600 via-blue-600 to-indigo-600 relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none animate-[pulse_8s_ease-in-out_infinite]" />

        <div className="relative max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <FadeIn>
            <div className="inline-flex items-center gap-2 bg-white/15 text-white text-xs font-bold px-4 py-2 rounded-full mb-8 backdrop-blur-sm">
              <Sparkles size={12} /> Free Forever — No Credit Card Needed
            </div>
            <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-5 leading-tight">
              Ready to Transform<br />Your Institution?
            </h2>
            <p className="text-white/70 text-base md:text-lg mb-10 max-w-xl mx-auto leading-relaxed">
              17 features, real SQLite database, JWT security, PDF exports — everything your institution needs, completely free.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button onClick={onGetStarted}
                className="flex items-center justify-center gap-2 bg-white text-violet-700 font-bold px-9 py-4 rounded-2xl hover:bg-gray-50 hover:scale-105 shadow-2xl shadow-black/20 text-sm transition-all">
                Get Started Free <ArrowRight size={16} />
              </button>
              <a href="#features"
                className="flex items-center justify-center gap-2 bg-white/15 text-white font-bold px-9 py-4 rounded-2xl hover:bg-white/25 backdrop-blur-sm text-sm transition-all border border-white/20">
                View All Features
              </a>
            </div>
            <div className="flex items-center justify-center gap-6 mt-10 flex-wrap">
              {['17 features','SQLite database','JWT secured','PDF export'].map(b => (
                <div key={b} className="flex items-center gap-1.5 text-white/70 text-xs font-semibold">
                  <CheckCircle size={12} /> {b}
                </div>
              ))}
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ══ FOOTER ══════════════════════════════════════════════ */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-violet-500 to-blue-500 rounded-xl flex items-center justify-center">
                <GraduationCap size={18} className="text-white" />
              </div>
              <div>
                <p className="font-extrabold text-white text-base">SmartEdu</p>
                <p className="text-xs text-gray-500">Smart Education Management System</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-6 justify-center">
              {NAV_LINKS.map(([href, label]) => (
                <a key={href} href={href} className="text-sm text-gray-400 hover:text-white transition-colors font-medium">{label}</a>
              ))}
              <button onClick={onGetStarted} className="text-sm text-violet-400 hover:text-violet-300 transition-colors font-bold">
                Sign In →
              </button>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-gray-600">© {new Date().getFullYear()} SmartEdu. Built with React + FastAPI + SQLite.</p>
            <div className="flex gap-2 flex-wrap justify-center">
              {['React 19','FastAPI','SQLite','Tailwind CSS','Recharts','jsPDF'].map(t => (
                <span key={t} className="text-[10px] font-semibold text-gray-700 bg-gray-800 px-2 py-0.5 rounded-md">{t}</span>
              ))}
            </div>
          </div>
        </div>
      </footer>

      {/* ── Scroll to top ─────────────────────────────────────── */}
      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-6 right-6 z-50 w-11 h-11 bg-violet-600 text-white rounded-2xl shadow-xl shadow-violet-300/40 flex items-center justify-center hover:bg-violet-700 hover:scale-110 transition-all">
          <ArrowUp size={18} />
        </button>
      )}

      {/* ── Global CSS ────────────────────────────────────────── */}
      <style>{`
        @keyframes marquee {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-8px); }
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default LandingPage;
