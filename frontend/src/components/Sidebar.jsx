import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ClipboardList, Briefcase, TrendingUp,
  BookOpen, MessageSquare, FileText, Users, Settings,
  LogOut, GraduationCap, ChevronRight, CalendarDays, PenSquare,
  IndianRupee, CalendarRange, BarChart2, UserCircle
} from 'lucide-react';
import api from '../api/config';

const Sidebar = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const [unreadMessages, setUnreadMessages] = useState(0);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const res = await api.get(`/messages/unread-count?email=${user.email}`);
        setUnreadMessages(res.data.count || 0);
      } catch {}
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 15000);
    return () => clearInterval(interval);
  }, [user.email]);

  const allNavItems = [
    { to: '/dashboard',    icon: <LayoutDashboard size={18} />, label: 'Dashboard',        roles: ['admin', 'mentor', 'student'] },
    { to: '/notices',      icon: <ClipboardList size={18} />,   label: 'Notice Board',      roles: ['admin', 'mentor', 'student'] },
    { to: '/placements',   icon: <Briefcase size={18} />,       label: 'Placements',        roles: ['admin', 'mentor', 'student'] },
    { to: '/assignments',  icon: <PenSquare size={18} />,       label: 'Assignments',       roles: ['admin', 'mentor', 'student'] },
    { to: '/fees',         icon: <IndianRupee size={18} />,     label: 'Fee Management',    roles: ['admin', 'mentor', 'student'] },
    { to: '/timetable',    icon: <CalendarRange size={18} />,   label: 'Timetable',         roles: ['admin', 'mentor', 'student'] },
    { to: '/analytics',    icon: <BarChart2 size={18} />,       label: 'Analytics',         roles: ['admin', 'mentor'] },
    { to: '/profile',      icon: <UserCircle size={18} />,     label: 'My Profile',        roles: ['admin', 'mentor', 'student'] },
    { to: '/performance',  icon: <TrendingUp size={18} />,      label: 'Performance',       roles: ['admin', 'mentor', 'student'] },
    { to: '/attendance',   icon: <CalendarDays size={18} />,    label: 'Attendance',        roles: ['admin', 'mentor', 'student'] },
    { to: '/courses',      icon: <BookOpen size={18} />,        label: 'Courses',           roles: ['admin', 'mentor', 'student'] },
    { to: '/messages',     icon: <MessageSquare size={18} />,   label: 'Messages',          roles: ['admin', 'mentor', 'student'], badge: unreadMessages },
    { to: '/applications', icon: <FileText size={18} />,        label: 'Applications',      roles: ['admin', 'mentor'] },
    { to: '/users',        icon: <Users size={18} />,           label: 'User Management',   roles: ['admin'] },
    { to: '/settings',     icon: <Settings size={18} />,        label: 'Settings',          roles: ['admin', 'mentor', 'student'] },
  ];

  const navItems = allNavItems.filter((item) => item.roles.includes(user.role));

  const roleColors = {
    admin: 'from-purple-500 to-purple-700',
    mentor: 'from-blue-500 to-blue-700',
    student: 'from-primary-500 to-primary-700',
  };

  const roleBadgeColors = {
    admin: 'bg-purple-100 text-purple-700',
    mentor: 'bg-blue-100 text-blue-700',
    student: 'bg-green-100 text-green-700',
  };

  const getInitials = (name) =>
    name ? name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase() : 'U';

  return (
    <div className="w-64 bg-white border-r border-gray-100 h-screen flex flex-col fixed left-0 top-0 z-30 shadow-sm">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-gray-100 flex items-center gap-3">
        <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center shadow-md shadow-primary-500/30">
          <GraduationCap size={20} className="text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-gray-900 leading-tight">SmartEdu</h1>
          <p className="text-[10px] text-gray-400 font-medium leading-none">Education Portal</p>
        </div>
      </div>

      {/* User card */}
      <div
        className="mx-4 mt-4 p-3 rounded-2xl bg-gray-50 border border-gray-100 flex items-center gap-3 cursor-pointer hover:border-primary-200 hover:bg-primary-50/30 transition-all"
        onClick={() => navigate('/profile')}
      >
        <div
          className={`w-10 h-10 rounded-xl bg-gradient-to-br ${roleColors[user.role] || roleColors.student} flex items-center justify-center text-white font-bold text-sm shadow-md flex-shrink-0`}
        >
          {getInitials(user.name)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-800 truncate">{user.name}</p>
          <span className={`text-[10px] font-bold capitalize px-2 py-0.5 rounded-full ${roleBadgeColors[user.role]}`}>
            {user.role}
          </span>
        </div>
        <ChevronRight size={14} className="text-gray-400 flex-shrink-0" />
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-3 pb-2 mt-1">Main Menu</p>
        {navItems.map((item) => (
          <NavItem key={item.to} to={item.to} icon={item.icon} label={item.label} badge={item.badge} />
        ))}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-gray-100">
        <button
          onClick={onLogout}
          className="flex items-center w-full px-4 py-2.5 text-sm font-medium text-red-500 rounded-xl hover:bg-red-50 transition-colors gap-3"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </div>
  );
};

const NavItem = ({ to, icon, label, badge }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      `flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-150 gap-3 group ${
        isActive
          ? 'bg-primary-600 text-white shadow-md shadow-primary-500/30'
          : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
      }`
    }
  >
    {({ isActive }) => (
      <>
        <span className={`flex-shrink-0 ${isActive ? 'text-white' : 'text-gray-400 group-hover:text-gray-600'}`}>
          {icon}
        </span>
        <span className="flex-1">{label}</span>
        {badge > 0 && (
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center ${
            isActive ? 'bg-white text-primary-600' : 'bg-primary-600 text-white'
          }`}>
            {badge > 9 ? '9+' : badge}
          </span>
        )}
      </>
    )}
  </NavLink>
);

export default Sidebar;
