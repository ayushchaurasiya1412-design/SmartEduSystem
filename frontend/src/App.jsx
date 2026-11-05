import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import NoticeBoard from './pages/NoticeBoard';
import Placements from './pages/Placements';
import Performance from './pages/Performance';
import Users from './pages/Users';
import Applications from './pages/Applications';
import Courses from './pages/Courses';
import Messages from './pages/Messages';
import Settings from './pages/Settings';
import Attendance from './pages/Attendance';
import Assignments from './pages/Assignments';
import Fees from './pages/Fees';
import Timetable from './pages/Timetable';
import Analytics from './pages/Analytics';
import Profile from './pages/Profile';

function App() {
  // 'landing' | 'login' | 'app'
  const [screen, setScreen] = useState(() => {
    try {
      const savedUser = localStorage.getItem('smartedu_user');
      if (savedUser) return 'app';
      // If they've used the app before, go straight to login
      const lastRole = localStorage.getItem('smartedu_last_role');
      if (lastRole) return 'login';
      return 'landing';
    } catch {
      return 'landing';
    }
  });

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('smartedu_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem('smartedu_user', JSON.stringify(userData));
    setScreen('app');
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('smartedu_user');
    localStorage.removeItem('smartedu_last_role');
    setScreen('landing');
  };

  if (screen === 'landing') {
    return <LandingPage onGetStarted={() => setScreen('login')} />;
  }

  if (screen === 'login' || !user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout user={user} onLogout={handleLogout} />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="notices" element={<NoticeBoard />} />
          <Route path="placements" element={<Placements />} />
          <Route path="performance" element={<Performance />} />
          <Route path="courses" element={<Courses />} />
          <Route path="messages" element={<Messages />} />
          <Route path="applications" element={<Applications />} />
          <Route path="users" element={<Users />} />
          <Route path="settings" element={<Settings />} />
          <Route path="attendance"   element={<Attendance />} />
          <Route path="assignments"  element={<Assignments />} />
          <Route path="fees"         element={<Fees />} />
          <Route path="timetable"    element={<Timetable />} />
          <Route path="analytics"    element={<Analytics />} />
          <Route path="profile"      element={<Profile />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
