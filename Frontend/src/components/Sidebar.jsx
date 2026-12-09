import { allowedPage } from '../services/pageAccess.js';
import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router';

const navItems = [
  { label: 'Dashboard', icon: 'dashboard', slug: '/admin/dashboard' },
];

const dashboardSubmenu = [
  {label:'Coupon',icon:'categories',slug:'/admin/coupons'},
  { label: 'Roles', icon: 'roles', slug: '/admin/roles' },
  { label: 'Users', icon: 'students', slug: '/admin/users' },
  { label: 'Payments', icon: 'payments', slug: '/admin/payments' },
  { label: 'Reports', icon: 'reports', slug: '/admin/reports' },
];

const coursesSubmenu = [
  { label: 'Categories', icon: 'categories', slug: '/admin/categories' },
  { label: 'Orders', icon: 'orders', slug: '/admin/orders' },
  { label: 'Students', icon: 'students', slug: '/admin/istudents' },
  { label: 'My Courses', icon: 'programs', slug: '/admin/my-courses' },
  { label: 'My Orders', icon: 'payments', slug: '/admin/my-orders' },
  { label: 'My Certificates', icon: 'certificate', slug: '/admin/my-certificates' },
];

const courseRoutes = ['/admin/courses', ...coursesSubmenu.map((item) => item.slug)];

const settingsItems = [
  ['Announcement', '/admin/announcement', 'reports'],
  ['Quick Control', '/admin/quick-control', 'settings'],
  ['Quick Pop Up', '/admin/quick-pop-up', 'lecturers'],
  ['News', '/admin/news', 'programs'],
  ['Categories', '/admin/news-categories', 'categories'],
];

const accountItems = [
  { label: 'Profile', icon: 'profile', slug: '/admin/profile' },
  { label: 'Logout', icon: 'logout', slug: '/admin/logout' },
];

function NavIcon({ name }) {
  const paths = {
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    students: <><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="8.5" cy="7" r="4" /><path d="M20 8v6M23 11h-6" /></>,
    programs: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /></>,
    courses: <><path d="m2 10 10-5 10 5-10 5-10-5Z" /><path d="M6 12v5c3 2 9 2 12 0v-5" /><path d="M22 10v6" /></>,
    categories: <><path d="M20.6 13.1 11 22.7 1.3 13V3.3H11l9.6 9.8Z" /><circle cx="6.5" cy="8.5" r="1.5" /></>,
    orders: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
    certificate: <><circle cx="12" cy="9" r="5" /><path d="m8.5 13-1 8 4.5-2 4.5 2-1-8" /><path d="m10 9 1.3 1.3L14 7.5" /></>,
    lecturers: <><path d="M3 3h18v13H3z" /><path d="m8 21 4-5 4 5M8 8h8M8 12h5" /></>,
    payments: <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20M6 15h2" /></>,
    reports: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
    roles: <><path d="M12 3 4 6v5c0 5 3.4 8.8 8 10 4.6-1.2 8-5 8-10V6l-8-3Z" /><path d="m9 12 2 2 4-4" /></>,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21h-4v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3v-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3h4v.09A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.14.38.36.72.66 1 .3.28.68.42 1.1.4H21v4h-.09A1.7 1.7 0 0 0 19.4 15Z" /></>,
  };

  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

export default function Sidebar({ open, onClose, collapsed = false, onToggleCollapsed, account }) {
  const location = useLocation();
  const [openSection, setOpenSection] = useState(null);
  const dashboardOpen = openSection === 'dashboard';
  const coursesOpen = openSection === 'courses';
  const settingsOpen = openSection === 'settings';
  const availableSettings = settingsItems.filter(([, path]) => allowedPage(account, path));

  function toggleSection(section) {
    if (collapsed) onToggleCollapsed();
    setOpenSection((current) => current === section && !collapsed ? null : section);
  }

  useEffect(() => {
    const path = location.pathname;
    const dashboardRoutes = ['/admin/dashboard', ...dashboardSubmenu.map((item) => item.slug)];

    if (dashboardRoutes.includes(path)) setOpenSection('dashboard');
    else if (courseRoutes.includes(path)) setOpenSection('courses');
    else if (path.startsWith('/admin/')) setOpenSection('settings');
    else setOpenSection(null);
  }, [location.pathname]);

  return (
    <>
      <button
        type="button"
        aria-label="Close navigation"
        onClick={onClose}
        className={`fixed inset-x-0 bottom-0 top-[76px] z-30 bg-black/45 transition-opacity lg:hidden ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />

      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-label={collapsed ? 'Open sidebar' : 'Close sidebar'}
        title={collapsed ? 'Open sidebar' : 'Close sidebar'}
        className={`fixed top-[88px] z-50 hidden h-10 w-10 place-items-center rounded-none border-0 bg-transparent text-[var(--heading)] shadow-none transition-[left,background-color,color,border-color] duration-200 hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)] lg:grid ${collapsed ? 'left-[32px]' : 'left-[220px]'}`}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <aside
        className={`fixed bottom-0 left-0 top-[76px] z-40 flex w-[260px] flex-col border-r border-[var(--border)] bg-[var(--surface-raised)] px-4 pb-6 pt-6 transition-[width,transform,padding] duration-200 ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:pb-0 ${collapsed ? 'lg:w-[72px] lg:px-3' : 'lg:w-[260px] lg:px-4'}`}
      >
        <p className={`flex h-4 items-center px-3 text-[10px] leading-none font-bold uppercase tracking-[0.18em] text-[var(--muted)] ${collapsed ? 'lg:sr-only' : ''}`}>
          Admin portal
        </p>

        <nav className="mt-4 space-y-1" aria-label="Dashboard navigation">
          {navItems.filter(() => allowedPage(account, '/admin/dashboard') || dashboardSubmenu.some(item => allowedPage(account, item.slug))).map((item) => (
            <div key={item.label} className="relative">
              <NavLink
                to={allowedPage(account, item.slug) ? item.slug : dashboardSubmenu.find(child => allowedPage(account, child.slug))?.slug}
                onClick={() => toggleSection('dashboard')}
                title={collapsed ? item.label : undefined}
                aria-expanded={dashboardOpen}
                aria-controls="dashboard-submenu"
                aria-current={location.pathname === item.slug ? 'page' : false}
                className={({ isActive }) => `flex w-full items-center gap-3 rounded-[5px] px-3 py-3 text-left text-sm font-bold transition ${collapsed ? 'lg:justify-center lg:gap-0 lg:px-0' : ''} ${
                  location.pathname === item.slug
                    ? 'bg-[var(--sidebar-active)] text-white shadow-[0_8px_18px_var(--sidebar-active-shadow)] hover:bg-[var(--sidebar-active-hover)]'
                    : 'text-[var(--muted)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]'
                }`}
              >
                <NavIcon name={item.icon} />
                <span className={collapsed ? 'lg:hidden' : ''}>{item.label}</span>
                <svg
                  viewBox="0 0 24 24"
                  className={`ml-auto h-4 w-4 transition-transform duration-200 ${collapsed ? 'lg:hidden' : ''} ${dashboardOpen ? 'rotate-180' : 'rotate-0'}`}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </NavLink>
            </div>
          ))}

          {dashboardOpen && <div id="dashboard-submenu" className={`space-y-1 py-1 ${collapsed ? 'lg:ml-0 lg:border-0 lg:pl-0' : 'ml-5 border-l border-[var(--border)] pl-3'}`}>
            {dashboardSubmenu.filter(item => allowedPage(account, item.slug)).map((item) => (
              <NavLink
                key={item.label}
                to={item.slug}
                onClick={() => {
                  if (collapsed) onToggleCollapsed();
                  onClose();
                }}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) => `flex w-full items-center gap-3 rounded-[5px] px-3 py-2.5 text-left text-[13px] font-bold transition ${collapsed ? 'lg:justify-center lg:gap-0 lg:px-0' : ''} ${
                  isActive
                    ? 'bg-[var(--sidebar-active)] text-white shadow-[0_6px_14px_var(--sidebar-active-shadow)] hover:bg-[var(--sidebar-active-hover)]'
                    : 'text-[var(--muted)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]'
                }`}
              >
                {({ isActive }) => (
                  <>
                    <NavIcon name={item.icon} />
                    <span className={collapsed ? 'lg:hidden' : ''}>{item.label}</span>
                    {isActive && <span className={`ml-auto h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] ${collapsed ? 'lg:hidden' : ''}`} />}
                  </>
                )}
              </NavLink>
            ))}
          </div>}

          {(allowedPage(account, '/admin/courses') || coursesSubmenu.some(item => allowedPage(account, item.slug))) && <>
          <NavLink
            to={allowedPage(account, '/admin/courses') ? '/admin/courses' : coursesSubmenu.find(item => allowedPage(account, item.slug))?.slug}
            onClick={() => toggleSection('courses')}
            title={collapsed ? 'Courses' : undefined}
            aria-expanded={coursesOpen}
            aria-controls="courses-submenu"
            aria-current={location.pathname === '/admin/courses' ? 'page' : false}
            className={() => `flex w-full items-center gap-3 rounded-[5px] px-3 py-3 text-left text-sm font-bold transition ${collapsed ? 'lg:justify-center lg:gap-0 lg:px-0' : ''} ${
              location.pathname === '/admin/courses'
                ? 'bg-[var(--sidebar-active)] text-white shadow-[0_8px_18px_var(--sidebar-active-shadow)] hover:bg-[var(--sidebar-active-hover)]'
                : 'text-[var(--muted)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]'
            }`}
          >
            <NavIcon name="courses" />
            <span className={collapsed ? 'lg:hidden' : ''}>Courses</span>
            <svg
              viewBox="0 0 24 24"
              className={`ml-auto h-4 w-4 transition-transform duration-200 ${collapsed ? 'lg:hidden' : ''} ${coursesOpen ? 'rotate-180' : 'rotate-0'}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </NavLink>

          {coursesOpen && <div id="courses-submenu" className={`space-y-1 py-1 ${collapsed ? 'lg:ml-0 lg:border-0 lg:pl-0' : 'ml-5 border-l border-[var(--border)] pl-3'}`}>
            {coursesSubmenu.filter(item => allowedPage(account, item.slug)).map((item) => (
              <NavLink
                key={item.label}
                to={item.slug}
                onClick={() => {
                  if (collapsed) onToggleCollapsed();
                  onClose();
                }}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) => `flex w-full items-center gap-3 rounded-[5px] px-3 py-2.5 text-left text-[13px] font-bold transition ${collapsed ? 'lg:justify-center lg:gap-0 lg:px-0' : ''} ${
                  isActive
                    ? 'bg-[var(--sidebar-active)] text-white shadow-[0_6px_14px_var(--sidebar-active-shadow)] hover:bg-[var(--sidebar-active-hover)]'
                    : 'text-[var(--muted)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]'
                }`}
              >
                {({ isActive }) => (
                  <>
                    <NavIcon name={item.icon} />
                    <span className={collapsed ? 'lg:hidden' : ''}>{item.label}</span>
                    {isActive && <span className={`ml-auto h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] ${collapsed ? 'lg:hidden' : ''}`} />}
                  </>
                )}
              </NavLink>
            ))}
          </div>}

          </>}
          {(availableSettings.length > 0) && <>
          <button type="button" aria-expanded={settingsOpen} aria-controls="settings-submenu" onClick={() => toggleSection('settings')} className={'flex w-full items-center gap-3 rounded-[5px] px-3 py-3 text-left text-sm font-bold text-[var(--heading)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)] ' + (collapsed ? 'lg:justify-center lg:px-0' : '')} title="Settings">
            <NavIcon name="settings" /><span className={collapsed ? 'lg:hidden' : ''}>Settings</span><svg viewBox="0 0 24 24" className={`ml-auto h-4 w-4 transition-transform duration-200 ${collapsed ? 'lg:hidden' : ''} ${settingsOpen ? 'rotate-180' : 'rotate-0'}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
          </button>
          {settingsOpen && <div id="settings-submenu" className={'space-y-1 py-1 ' + (collapsed ? 'lg:ml-0' : 'ml-5 border-l border-[var(--border)] pl-3')}>
            {availableSettings.map(([label, slug, icon]) => <NavLink key={slug} to={slug} onClick={() => { if (collapsed) onToggleCollapsed(); onClose(); }} title={label} className={({ isActive }) => 'flex w-full items-center gap-3 rounded-[5px] px-3 py-2.5 text-sm font-bold ' + (slug === '/admin/news-categories' && !collapsed ? 'ml-3 max-w-[calc(100%-12px)] border-l border-[var(--border)] ' : '') + (collapsed ? 'lg:justify-center lg:px-0 ' : '') + (isActive ? 'bg-[var(--sidebar-active)] text-white' : 'text-[var(--muted)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]')}><NavIcon name={icon} /><span className={collapsed ? 'lg:hidden' : ''}>{label}</span></NavLink>)}
          </div>}
          </>}
        </nav>

        <div className="mt-auto border-t border-[var(--border)] pt-4 lg:flex lg:h-[56px] lg:items-center lg:pt-0">
          <div className={`grid w-full gap-2 ${collapsed ? 'lg:grid-cols-1' : 'grid-cols-2'}`}>
            {accountItems.filter(item => allowedPage(account, item.slug)).map((item) => (
              <NavLink
                key={item.label}
                to={item.slug}
                onClick={() => {
                  if (collapsed) onToggleCollapsed();
                  onClose();
                }}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) => `flex w-full items-center justify-center gap-2 rounded-[5px] px-2 py-3 text-center text-[12px] font-bold transition ${collapsed ? 'lg:gap-0 lg:px-0' : ''} ${
                  isActive
                    ? 'bg-[var(--sidebar-active)] text-white shadow-[0_6px_14px_var(--sidebar-active-shadow)] hover:bg-[var(--sidebar-active-hover)]'
                    : item.label === 'Logout'
                      ? 'text-[var(--danger)] hover:bg-[var(--logout-hover-bg)] hover:text-[var(--interactive-hover-text)]'
                      : 'text-[var(--muted)] hover:bg-[var(--interactive-hover-bg)] hover:text-[var(--interactive-hover-text)]'
                }`}
              >
                {({ isActive }) => (
                  <>
                    <NavIcon name={item.icon} />
                    <span className={collapsed ? 'lg:hidden' : ''}>{item.label}</span>
                    {isActive && <span className={`h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] ${collapsed ? 'lg:hidden' : ''}`} />}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      </aside>
    </>
  );
}
