import React, { useState, useEffect, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Send, Inbox, Mail, Plus, X, Search,
  ChevronRight, Clock, CheckCheck, Trash2, User
} from 'lucide-react';
import api from '../api/config';
import { FadeIn, FadeInGroup, ScaleIn } from '../utils/animations';

const Messages = () => {
  const { user } = useOutletContext();
  const [inbox, setInbox] = useState([]);
  const [sent, setSent] = useState([]);
  const [users, setUsers] = useState([]);
  const [tab, setTab] = useState('inbox');
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [compose, setCompose] = useState({ receiver_email: '', subject: '', body: '' });
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState({ show: false, message: '' });

  useEffect(() => {
    fetchAll();
    // Poll for new messages
    const interval = setInterval(fetchAll, 15000);
    return () => clearInterval(interval);
  }, []);

  const fetchAll = async () => {
    try {
      const [msgRes, userRes] = await Promise.all([
        api.get(`/messages?email=${user.email}`),
        api.get(`/users`),
      ]);
      setInbox(msgRes.data.inbox);
      setSent(msgRes.data.sent);
      setUsers(userRes.data.filter((u) => u.email !== user.email));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message) => {
    setToast({ show: true, message });
    setTimeout(() => setToast({ show: false, message: '' }), 3500);
  };

  const handleSelect = async (msg) => {
    setSelected(msg);
    if (!msg.is_read && tab === 'inbox') {
      try {
        await api.put(`/messages/${msg.id}/read`);
        setInbox((prev) => prev.map((m) => (m.id === msg.id ? { ...m, is_read: true } : m)));
      } catch {}
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    try {
      await api.delete(`/messages/${id}`);
      setInbox((prev) => prev.filter((m) => m.id !== id));
      setSent((prev) => prev.filter((m) => m.id !== id));
      if (selected?.id === id) setSelected(null);
      showToast('Message deleted.');
    } catch {}
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!compose.receiver_email || !compose.subject || !compose.body) return;
    setSending(true);
    try {
      await api.post(`/messages`, {
        sender_email: user.email,
        receiver_email: compose.receiver_email,
        subject: compose.subject,
        body: compose.body,
      });
      await fetchAll();
      setIsComposeOpen(false);
      setCompose({ receiver_email: '', subject: '', body: '' });
      showToast('Message sent successfully!');
    } catch {
      showToast('Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleReply = (msg) => {
    setCompose({ receiver_email: msg.sender_email, subject: `Re: ${msg.subject}`, body: '' });
    setIsComposeOpen(true);
  };

  const formatTime = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const currentList = tab === 'inbox' ? inbox : sent;
  const filtered = currentList.filter(
    (m) =>
      (tab === 'inbox' ? m.sender_email : m.receiver_email).toLowerCase().includes(search.toLowerCase()) ||
      m.subject.toLowerCase().includes(search.toLowerCase())
  );

  const unreadCount = inbox.filter((m) => !m.is_read).length;

  const getUserName = (email) => {
    const u = users.find((u) => u.email === email);
    return u ? u.name : email;
  };

  const getInitials = (name) =>
    name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  const avatarColors = ['bg-blue-500', 'bg-purple-500', 'bg-green-500', 'bg-amber-500', 'bg-red-500', 'bg-indigo-500'];
  const getAvatarColor = (email) => avatarColors[email.charCodeAt(0) % avatarColors.length];

  return (
    <div className="space-y-4">
      {/* Header */}
      <FadeIn>
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Messages</h1>
          <p className="text-gray-500 mt-1 text-sm">
            {unreadCount > 0 ? `${unreadCount} unread message${unreadCount > 1 ? 's' : ''}` : 'All caught up!'}
          </p>
        </div>
        <button
          onClick={() => { setCompose({ receiver_email: '', subject: '', body: '' }); setIsComposeOpen(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition font-medium text-sm shadow-sm shadow-primary-500/30"
        >
          <Plus size={16} /> Compose
        </button>
      </div>
      </FadeIn>

      <FadeIn delay={100}>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex h-[600px]">
        {/* Left panel - message list */}
        <div className="w-72 flex-shrink-0 border-r border-gray-100 flex flex-col">
          {/* Tabs */}
          <div className="flex border-b border-gray-100">
            <button
              onClick={() => { setTab('inbox'); setSelected(null); }}
              className={`flex-1 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${tab === 'inbox' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <Inbox size={15} /> Inbox
              {unreadCount > 0 && (
                <span className="bg-primary-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              onClick={() => { setTab('sent'); setSelected(null); }}
              className={`flex-1 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${tab === 'sent' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-500 hover:text-gray-700'}`}
            >
              <Send size={15} /> Sent
            </button>
          </div>

          {/* Search */}
          <div className="p-3 border-b border-gray-50">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:ring-1 focus:ring-primary-500/30 focus:border-primary-500 outline-none bg-gray-50"
              />
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex justify-center items-center h-32">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-6 text-center text-gray-400">
                <Mail size={28} className="mx-auto mb-2 text-gray-300" />
                <p className="text-sm">No messages</p>
              </div>
            ) : (
              filtered.map((msg) => {
                const counterpart = tab === 'inbox' ? msg.sender_email : msg.receiver_email;
                const name = getUserName(counterpart);
                const isActive = selected?.id === msg.id;
                const isUnread = !msg.is_read && tab === 'inbox';
                return (
                  <div
                    key={msg.id}
                    onClick={() => handleSelect(msg)}
                    className={`px-3 py-3 cursor-pointer border-b border-gray-50 hover:bg-gray-50 transition-colors relative group ${isActive ? 'bg-primary-50 border-l-2 border-l-primary-500' : ''} ${isUnread ? 'bg-blue-50/30' : ''}`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ${getAvatarColor(counterpart)}`}>
                        {getInitials(name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className={`text-xs truncate ${isUnread ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}>
                            {name}
                          </span>
                          <span className="text-[10px] text-gray-400 flex-shrink-0 ml-1">{formatTime(msg.timestamp)}</span>
                        </div>
                        <p className={`text-xs truncate ${isUnread ? 'font-semibold text-gray-800' : 'text-gray-600'}`}>
                          {msg.subject}
                        </p>
                        <p className="text-[10px] text-gray-400 truncate mt-0.5">{msg.body}</p>
                      </div>
                    </div>
                    {isUnread && <div className="absolute right-3 top-1/2 -translate-y-1/2 w-2 h-2 bg-primary-500 rounded-full" />}
                    <button
                      onClick={(e) => handleDelete(msg.id, e)}
                      className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-red-500 p-0.5"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right panel - message view */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {selected ? (
            <>
              <div className="p-5 border-b border-gray-100 bg-gray-50/50">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">{selected.subject}</h2>
                    <div className="flex items-center gap-3 mt-1">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold ${getAvatarColor(selected.sender_email)}`}>
                        {getInitials(getUserName(selected.sender_email))}
                      </div>
                      <div className="text-xs text-gray-500">
                        <span className="font-semibold text-gray-700">{getUserName(selected.sender_email)}</span>
                        <span className="mx-1">→</span>
                        <span>{getUserName(selected.receiver_email)}</span>
                      </div>
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <Clock size={11} />
                        {new Date(selected.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                  {tab === 'inbox' && (
                    <button
                      onClick={() => handleReply(selected)}
                      className="flex items-center gap-2 px-3 py-1.5 bg-primary-600 text-white text-xs font-semibold rounded-lg hover:bg-primary-700 transition"
                    >
                      <Send size={12} /> Reply
                    </button>
                  )}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-6">
                <div className="prose prose-sm max-w-none">
                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap text-sm">{selected.body}</p>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
                <Mail size={28} className="text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-700">Select a message</h3>
              <p className="text-gray-400 text-sm mt-1">Click on a message from the list to read it.</p>
              <button
                onClick={() => { setCompose({ receiver_email: '', subject: '', body: '' }); setIsComposeOpen(true); }}
                className="mt-4 flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition text-sm font-medium"
              >
                <Plus size={15} /> Compose New
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Compose Modal */}
      </FadeIn>
      {isComposeOpen && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <Mail size={18} className="text-primary-600" /> New Message
              </h3>
              <button onClick={() => setIsComposeOpen(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSend} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">To</label>
                <select
                  value={compose.receiver_email}
                  onChange={(e) => setCompose({ ...compose, receiver_email: e.target.value })}
                  required
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none bg-white"
                >
                  <option value="">Select recipient...</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.email}>{u.name} ({u.role})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={compose.subject}
                  onChange={(e) => setCompose({ ...compose, subject: e.target.value })}
                  placeholder="Message subject..."
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                <textarea
                  required
                  rows={5}
                  value={compose.body}
                  onChange={(e) => setCompose({ ...compose, body: e.target.value })}
                  placeholder="Write your message here..."
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none resize-none"
                />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setIsComposeOpen(false)}
                  className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-xl font-medium text-sm hover:bg-gray-200 transition">
                  Cancel
                </button>
                <button type="submit" disabled={sending}
                  className="flex-1 py-2.5 bg-primary-600 text-white rounded-xl font-semibold text-sm hover:bg-primary-700 transition shadow-sm shadow-primary-500/30 flex items-center justify-center gap-2 disabled:opacity-60">
                  {sending ? (
                    <><div className="animate-spin h-4 w-4 border-2 border-white border-b-transparent rounded-full" /> Sending...</>
                  ) : (
                    <><Send size={15} /> Send Message</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast.show && (
        <div className="fixed bottom-6 right-6 z-[100] bg-gray-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 text-sm font-medium">
          <CheckCheck size={16} className="text-green-400" />
          {toast.message}
        </div>
      )}
    </div>
  );
};

export default Messages;
