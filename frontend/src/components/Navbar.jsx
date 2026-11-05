import React, { useState, useEffect, useRef } from 'react';
import { Bell, CheckCircle2, MessageSquare, Search } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { API_BASE } from '../api/config';

const PAGE_TITLES = {
  '/dashboard': 'Overview Dashboard',
  '/notices': 'Notice Board',
  '/placements': 'Placements & Internships',
  '/performance': 'Performance Analysis',
  '/courses': 'My Courses',
  '/messages': 'Messages',
  '/attendance':   'Attendance Tracker',
  '/assignments':  'Assignments',
  '/fees':         'Fee Management',
  '/timetable':    'Class Timetable',
  '/analytics':    'Analytics Dashboard',
  '/profile':      'My Profile',
  '/users': 'User Management',
  '/settings': 'Settings',
};

const Navbar = ({ user, onLogout }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef(null);

  const pageTitle = PAGE_TITLES[location.pathname] || 'SmartEdu Portal';

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await fetch(`${API_BASE}/notifications`);
      if (res.ok) setNotifications(await res.json());
    } catch {}
  };

  const markAsRead = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/notifications/${id}`, { method: 'PUT' });
      if (res.ok) setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await fetch(`${API_BASE}/notifications/mark-all-read`, { method: 'PUT' });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch {}
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const formatTime = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    const diffMs = Date.now() - d;
    if (diffMs < 60000) return 'Just now';
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  const getInitials = (name) =>
    name
      ? name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
      : 'U';

  const roleColors = {
    admin: 'from-purple-500 to-purple-700',
    mentor: 'from-blue-500 to-blue-700',
    student: 'from-primary-500 to-primary-700',
  };

  return (
    <div className="h-16 bg-white border-b border-gray-100 flex items-center justify-between px-6 sticky top-0 z-20 shadow-sm">
      {/* Left: page title */}
      <div>
        <h2 className="text-lg font-bold text-gray-900 tracking-tight">{pageTitle}</h2>
        <p className="text-xs text-gray-400 capitalize hidden sm:block">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        </p>
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-3">
        {/* Messages quick link */}
        <button
          onClick={() => navigate('/messages')}
          className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-colors"
          title="Messages"
        >
          <MessageSquare size={18} />
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className="relative p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-xl transition-colors"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-gray-100 flex justify-between items-center">
                <h3 className="font-bold text-gray-900 text-sm">Notifications</h3>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-xs font-medium text-primary-600 hover:text-primary-700 flex items-center gap-1"
                  >
                    <CheckCircle2 size={12} /> Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-gray-50">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-gray-400 text-sm">
                    <Bell size={24} className="mx-auto mb-2 text-gray-300" />
                    No notifications yet
                  </div>
                ) : (
                  notifications.slice(0, 15).map((n) => (
                    <div
                      key={n.id}
                      className={`px-4 py-3 hover:bg-gray-50 transition-colors flex items-start gap-3 group ${!n.is_read ? 'bg-blue-50/40' : ''}`}
                    >
                      <div className={`mt-1.5 w-2 h-2 rounded-full flex-shrink-0 ${!n.is_read ? 'bg-primary-500' : 'bg-gray-200'}`} />
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm leading-snug ${!n.is_read ? 'font-medium text-gray-900' : 'text-gray-500'}`}>
                          {n.message}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">{formatTime(n.time)}</p>
                      </div>
                      {!n.is_read && (
                        <button
                          onClick={() => markAsRead(n.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-primary-500 hover:text-primary-700 p-1"
                          title="Mark as read"
                        >
                          <CheckCircle2 size={14} />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="w-px h-8 bg-gray-200" />

        {/* User */}
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate('/settings')}>
          <div
            className={`w-9 h-9 bg-gradient-to-br ${roleColors[user.role] || roleColors.student} rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-md flex-shrink-0`}
          >
            {getInitials(user.name)}
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-semibold text-gray-800 leading-tight group-hover:text-primary-600 transition-colors">
              {user.name}
            </p>
            <p className="text-xs text-gray-400 capitalize">{user.role}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Navbar;
