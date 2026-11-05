import React, { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

// Page transition wrapper — re-animates on every route change
const PageTransition = ({ children }) => {
  const location = useLocation();
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Re-trigger animation by removing + re-adding the class
    el.classList.remove('page-enter');
    // Force reflow
    void el.offsetWidth;
    el.classList.add('page-enter');
  }, [location.pathname]);

  return (
    <div ref={ref} className="page-enter">
      {children}
    </div>
  );
};

const Layout = ({ user, onLogout }) => {
  return (
    <div className="flex bg-[#f8fafc] min-h-screen font-sans text-gray-900">
      <Sidebar user={user} onLogout={onLogout} />
      <div className="flex-1 ml-64 flex flex-col min-h-screen">
        <Navbar user={user} onLogout={onLogout} />
        <main className="flex-1 p-8 overflow-auto">
          <div className="max-w-7xl mx-auto">
            <PageTransition>
              <Outlet context={{ user, role: user.role }} />
            </PageTransition>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
