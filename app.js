document.addEventListener('DOMContentLoaded', () => {
    // 1. Read Role from localStorage
    const role = localStorage.getItem('userRole') || 'mentee';
    const profileKey = 'profileData_' + role;
    const completeKey = 'profileComplete_' + role;

    // get current page name, handling empty path as well
    let currentPath = window.location.pathname.split('/').pop() || 'index.html';
    currentPath = currentPath.split('#')[0].split('?')[0];

    // 1.5 Route Protection Check
    const isProfileComplete = localStorage.getItem(completeKey) === 'true';

    if (currentPath !== 'index.html' && currentPath !== 'profile.html' && currentPath !== '') {
        if (!isProfileComplete) {
            window.location.href = 'profile.html';
            return;
        }
    }

    // Update Nav Avatar if exists
    const navAvatar = document.querySelector('.user-profile img.avatar') || document.getElementById('navAvatar');
    if (navAvatar) {
        const data = JSON.parse(localStorage.getItem(profileKey) || '{}');
        if (data.profileImage) {
            navAvatar.src = data.profileImage;
        } else {
            const name = data.name || role;
            navAvatar.src = `https://ui-avatars.com/api/?name=${name}&background=3B82F6&color=fff`;
        }
    }

    // 2. Generate Sidebar
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
        let navItems = '';

        if (role === 'admin') {
            navItems += `<a href="admin-dashboard.html" class="nav-item ${currentPath === 'admin-dashboard.html' ? 'active' : ''}"><i data-lucide="layout-dashboard"></i><span>Dashboard</span></a>`;
            navItems += `<a href="users.html" class="nav-item ${currentPath === 'users.html' ? 'active' : ''}"><i data-lucide="users"></i><span>User Management</span></a>`;
        } else if (role === 'mentor') {
            navItems += `<a href="mentor-dashboard.html" class="nav-item ${currentPath === 'mentor-dashboard.html' ? 'active' : ''}"><i data-lucide="layout-dashboard"></i><span>Dashboard</span></a>`;
        } else {
            navItems += `<a href="student-dashboard.html" class="nav-item ${currentPath === 'student-dashboard.html' ? 'active' : ''}"><i data-lucide="layout-dashboard"></i><span>Dashboard</span></a>`;
        }

        // Shared routes
        navItems += `
            <a href="profile.html" class="nav-item ${currentPath === 'profile.html' ? 'active' : ''}"><i data-lucide="user"></i><span>My Profile</span></a>
            <a href="notice-board.html" class="nav-item ${currentPath === 'notice-board.html' ? 'active' : ''}"><i data-lucide="bell"></i><span>Notice Board</span></a>
            <a href="placements.html" class="nav-item ${currentPath === 'placements.html' ? 'active' : ''}"><i data-lucide="briefcase"></i><span>Placements</span></a>
        `;

        if (role === 'mentee') {
            navItems += `<a href="my-applications.html" class="nav-item ${currentPath === 'my-applications.html' ? 'active' : ''}"><i data-lucide="file-check"></i><span>My Applications</span></a>`;
        }

        // Student and Mentor performance view
        if (role === 'mentee' || role === 'mentor') {
            navItems += `<a href="performance.html" class="nav-item ${currentPath === 'performance.html' ? 'active' : ''}"><i data-lucide="trending-up"></i><span>Performance Analysis</span></a>`;
        }

        sidebar.innerHTML = `
            <div class="sidebar-header">
                <div class="logo">
                    <i data-lucide="graduation-cap" class="logo-icon"></i>
                    <h2>SmartEdu</h2>
                </div>
            </div>
            <nav class="sidebar-nav">
                ${navItems}
            </nav>
            <div class="sidebar-footer">
                <a href="index.html" class="nav-item logout-btn" onclick="localStorage.removeItem('userRole')">
                    <i data-lucide="log-out"></i>
                    <span>Logout</span>
                </a>
            </div>
        `;

        // Re-initialize icons for dynamically added sidebar
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }

    // 3. Role-based Element Toggling (Admin-only buttons like "Add Notice" or "Add Opportunity")
    const adminElements = document.querySelectorAll('.admin-only');
    if (role === 'mentee') {
        adminElements.forEach(el => el.style.display = 'none');
    }

    // Run lucide icons init on load for the main body
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
});
