import CheckoutPage from './components/CheckoutPage.jsx';
import CartPage from './components/CartPage.jsx';
import CouponsPage from './components/CouponsPage.jsx';
import ReportsPage from './components/ReportsPage.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import StudentPortal from './components/StudentPortal.jsx';
import StudentDashboard from './components/StudentDashboard.jsx';
import CoursePlayerPage from './components/CoursePlayerPage.jsx';
import LearningPage from './components/LearningPage.jsx';
import CourseDetailPage from './components/CourseDetailPage.jsx';
import { useCallback, useEffect, useState } from 'react';
import { matchPath, Navigate, Route, Routes, useLocation } from 'react-router';
import { ForgotPasswordPage, LoginPage, SignUpPage, SetPasswordPage, VerifyEmailPage } from './components/AuthPages.jsx';
import CategoriesPage from './components/CategoriesPage.jsx';
import CoursesPage from './components/CoursesPage.jsx';
import PublicCoursesPage from './components/PublicCoursesPage.jsx';
import Header from './components/Header.jsx';
import HomePage from './components/HomePage.jsx';
import ContactPage from './components/ContactPage.jsx';
import SettingsPages from './components/SettingsPages.jsx';
import NewsPublicPage from './components/NewsPublicPage.jsx';
import LogoutPage from './components/LogoutPage.jsx';
import OrdersPage from './components/OrdersPage.jsx';
import ProfilePage from './components/ProfilePage.jsx';
import Sidebar from './components/Sidebar.jsx';
import UsersPage from './components/UsersPage.jsx';
import RolesPage from './components/RolesPage.jsx';
import StudentsPage from './components/StudentsPage.jsx';
import { allowedPage, firstAllowedPage } from './services/pageAccess.js';
import { api } from './services/api.js';
import { settingsApi } from './services/settingsApi.js';

const temporaryMainAdmin = {
  id: 'temporary-main-admin',
  name: 'Halsa',
  email: 'halsan252@gmail.com',
  role: 'Main Admin',
  is_system_admin: true,
  is_temporary: true,
  created_at: '2026-11-03T00:00:00.000Z',
};

const pageDetails = {
  courses: {
    eyebrow: 'Course management',
    title: 'Courses',
    description: 'Create and manage courses on the platform.',
  },
  categories: {
    eyebrow: 'Course management',
    title: 'Categories',
    description: 'Manage the categories available for courses.',
  },
  orders: {
    eyebrow: 'Course management',
    title: 'Orders',
    description: 'Review course orders and related activity.',
  },
  istudents: {
    eyebrow: 'Course management',
    title: 'Students',
    description: 'Review students connected to individual courses.',
  },
  'my-courses': {
    eyebrow: 'Learning',
    title: 'My Courses',
    description: 'Access courses assigned to your account.',
  },
  'my-orders': {
    eyebrow: 'Learning',
    title: 'My Orders',
    description: 'Review your course order history.',
  },
  'my-certificates': {
    eyebrow: 'Learning',
    title: 'My Certificates',
    description: 'View certificates connected to completed courses.',
  },
  roles: {
    eyebrow: 'Access management',
    title: 'Roles',
    description: 'Create roles and control permissions across the admin dashboard.',
  },
  users: {
    eyebrow: 'Account management',
    title: 'Users',
    description: 'Manage administrator accounts, status, and assigned roles.',
  },
  payments: {
    eyebrow: 'Finance management',
    title: 'Payments',
    description: 'Track student fees, payment status, and financial records.',
  },
  reports: {
    eyebrow: 'Platform insights',
    title: 'Reports',
    description: 'Review performance summaries and operational reports.',
  },
  settings: {
    eyebrow: 'System preferences',
    title: 'Settings',
    description: 'Configure the dashboard, account, and application preferences.',
  },
  profile: {
    eyebrow: 'Account settings',
    title: 'Profile',
    description: 'Review and update your administrator profile information.',
  },
  logout: {
    eyebrow: 'Account session',
    title: 'Logout',
    description: 'End the current administrator session securely.',
  },
};

function SectionPage({ page }) {
  const details = pageDetails[page];

  return (
    <section>
      <h1 className="text-3xl font-bold leading-tight text-[var(--heading)] sm:text-4xl">
        {details.title}
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">{details.description}</p>

      <div className="brand-card mt-8 p-8 sm:p-10">
        <div className="grid h-14 w-14 place-items-center rounded-[12px] bg-[var(--accent-primary)]/10 text-[var(--accent-text)]">
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 5h16M4 12h16M4 19h10" />
          </svg>
        </div>
        <h2 className="mt-6 text-2xl font-bold text-[var(--heading)]">{details.title} page</h2>
        <p className="mt-2 max-w-xl text-[var(--muted)]">
          This page now has its own URL slug and is ready for its features and data.
        </p>
      </div>
    </section>
  );
}

const legacyAdminRoutes = {'/dashboard': '/admin/dashboard', '/roles': '/admin/roles', '/users': '/admin/users', '/payments': '/admin/payments', '/reports': '/admin/reports', '/categories': '/admin/categories', '/orders': '/admin/orders', '/istudents': '/admin/istudents', '/my-courses': '/admin/my-courses', '/my-orders': '/admin/my-orders', '/my-certificates': '/admin/my-certificates', '/profile': '/admin/profile', '/settings': '/admin/settings', '/logout': '/admin/logout', '/admin/login': '/login', '/admin/signup': '/signup', '/forgot-password': '/admin/forgot-password'};

export default function App() {
  const location = useLocation();
  const [dark, setDark] = useState(() => localStorage.getItem('midnimo-theme') === 'dark');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [connected, setConnected] = useState(false);
  const [users, setUsers] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [adminsLoading, setAdminsLoading] = useState(true);
  const [account, setAccount] = useState(null);
  const [accessLoading, setAccessLoading] = useState(true);
  useEffect(() => {
    let active = true;
    if (!sessionStorage.getItem('midnimo-session')) { setAccount(null); setAccessLoading(false); return; }
    settingsApi('/auth/me').then(user => { if (active) setAccount(user); }).catch(() => { if (active) setAccount(null); }).finally(() => { if (active) setAccessLoading(false); });
    return () => { active = false; };
  }, [location.pathname]);

  const loadUsers = useCallback(async () => {
    try {
      const data = await api.getUsers();
      setUsers(data.users);
    } catch {
      setUsers([]);
    }
  }, []);

  const loadAdmins = useCallback(async () => {
    try {
      const data = await api.getAdmins();
      setAdmins(data.users);
    } catch {
      setAdmins([]);
    } finally {
      setAdminsLoading(false);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    localStorage.setItem('midnimo-theme', dark ? 'dark' : 'light');
  }, [dark]);

  useEffect(() => {
    api.health().then(() => setConnected(true)).catch(() => setConnected(false));
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (matchPath('/admin/users', location.pathname)) loadAdmins();
  }, [location.pathname, loadAdmins]);

  const authPageProps = {
    dark,
    onToggleTheme: () => setDark((current) => !current),
  };

  if (legacyAdminRoutes[location.pathname]) {
    return <Navigate to={legacyAdminRoutes[location.pathname] + location.search + location.hash} replace />;
  }
  if (location.pathname === '/admin' || location.pathname === '/admin/') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (['/login', '/signup', '/admin/forgot-password', '/set-password', '/verify-email'].includes(location.pathname)) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage {...authPageProps} />} />
        <Route path="/set-password" element={<SetPasswordPage {...authPageProps} />} />
        <Route path="/verify-email" element={<VerifyEmailPage {...authPageProps} />} />
        <Route path="/signup" element={<SignUpPage {...authPageProps} />} />
        <Route path="/admin/forgot-password" element={<ForgotPasswordPage {...authPageProps} />} />
      </Routes>
    );
  }

  if (/^\/(?:about|alumni)(?:\/|$)/.test(location.pathname)) {
    return <Navigate to="/home" replace />;
  }

  if (['/home', '/contact', '/news', '/courses', '/cart', '/checkout'].includes(location.pathname) || location.pathname.startsWith('/courses/') || location.pathname.startsWith('/news/')) {
    return (
      <Routes>
        <Route path="/checkout" element={<CheckoutPage {...authPageProps} />} />
        <Route path="/cart" element={<CartPage {...authPageProps} />} />
        <Route path="/courses/:slug" element={<CourseDetailPage {...authPageProps} />} />
        <Route path="/courses" element={<PublicCoursesPage {...authPageProps} />} />
        <Route path="/home" element={<HomePage dark={dark} onToggleTheme={() => setDark((current) => !current)} />} />
        <Route path="/contact" element={<ContactPage dark={dark} onToggleTheme={() => setDark((current) => !current)} />} />
        <Route path="/news" element={<NewsPublicPage dark={dark} onToggleTheme={() => setDark((current) => !current)} />} />
        <Route path="/news/:slug" element={<NewsPublicPage dark={dark} onToggleTheme={() => setDark((current) => !current)} />} />
      </Routes>
    );
  }

  if (accessLoading) return <p className="p-8" role="status">Checking access…</p>;
  if (!account || account.type !== 'admin') return <Navigate to="/login" replace />;
  const student = !account.is_system_admin && account.role?.toLowerCase() === 'student';
  if (student && location.pathname.startsWith('/admin/')) {
    const own = /^\/admin\/(dashboard|my-courses(?:\/[^/]+)?|my-orders|my-certificates|profile|logout)$/.test(location.pathname);
    return <Navigate to={(own ? location.pathname.replace('/admin/','/student/') : '/student/dashboard') + location.search + location.hash} replace />;
  }
  if (location.pathname.startsWith('/student')) {
    if (!student) return <Navigate to="/admin/dashboard" replace />;
    return <StudentPortal account={account} connected={connected} dark={dark} onToggleTheme={() => setDark(current => !current)} />;
  }
  if (location.pathname.startsWith('/admin/') && !allowedPage(account, location.pathname)) return <main className="min-h-screen bg-[image:var(--page-gradient)] p-8 text-[var(--heading)]"><h1 className="text-3xl font-bold">Access restricted</h1><p className="mt-4">Your role does not have permission to open this page.</p>{firstAllowedPage(account) ? <a href={firstAllowedPage(account)} className="mt-5 inline-block underline">Go to an allowed page</a> : <a href="/admin/logout" className="mt-5 inline-block underline">Log out</a>}</main>;

  return (
    <div className="min-h-screen bg-[image:var(--page-gradient)] text-[var(--body)]">
      <Header
        account={account}
        connected={connected}
        dark={dark}
        onToggleTheme={() => setDark((current) => !current)}
        onToggleSidebar={() => setSidebarOpen((current) => !current)}
      />
      <Sidebar
        account={account}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapsed={() => setSidebarCollapsed((current) => !current)}
      />

      <div className={`flex min-h-[calc(100vh-76px)] flex-col bg-[var(--background)] transition-[margin] duration-200 ${sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-[260px]'}`}>
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-5 pb-8 pt-16 sm:px-8 sm:pb-8 sm:pt-4 lg:px-10">
        <Routes>
          <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="/admin/dashboard" element={<AdminDashboard account={account} />} />
          <Route path="/admin/courses" element={<CoursesPage />} />
          <Route path="/admin/categories" element={<CategoriesPage />} />
          <Route path="/admin/orders" element={<LearningPage mode="orders" />} />
          <Route path="/admin/istudents" element={<StudentsPage />} />
          <Route path="/admin/my-courses/:slug" element={<CoursePlayerPage />} />
          <Route path="/admin/my-courses" element={<LearningPage />} />
          <Route path="/admin/my-orders" element={<LearningPage mode="my-orders" />} />
          <Route path="/admin/my-certificates" element={<SectionPage page="my-certificates" />} />
          <Route path="/admin/roles" element={<RolesPage />} />
          <Route path="/admin/users" element={<UsersPage users={admins} loading={adminsLoading} connected={connected} onRefresh={loadAdmins} />} />
          <Route path="/admin/payments" element={<SectionPage page="payments" />} />
          <Route path="/admin/reports" element={<ReportsPage />} />
          <Route path="/admin/coupons" element={<CouponsPage />} />
          <Route path="/admin/settings" element={<Navigate to="/admin/quick-control" replace />} />
          <Route path="/admin/announcement" element={<SettingsPages />} />
          <Route path="/admin/quick-control" element={<SettingsPages />} />
          <Route path="/admin/quick-pop-up" element={<SettingsPages />} />
          <Route path="/admin/news" element={<SettingsPages />} />
          <Route path="/admin/news/new" element={<SettingsPages />} />
          <Route path="/admin/news-categories" element={<SettingsPages />} />
          <Route path="/admin/profile" element={<ProfilePage user={account} connected={connected} />} />
          <Route path="/admin/logout" element={<LogoutPage />} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Routes>
      </main>

      <footer className="mt-auto border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-5 py-6 text-sm text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:h-[56px] lg:px-10 lg:py-0">
          <p>halsan Academy</p>
          <p>Education. Care. Community.</p>
        </div>
      </footer>
      </div>
    </div>
  );
}

