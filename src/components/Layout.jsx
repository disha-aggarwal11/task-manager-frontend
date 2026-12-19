import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ListTodo,
  Calendar,
  FolderKanban,
  BarChart3,
  LogOut,
  Bell,
  Plus,
  Search,
  Menu,
  X,
  HelpCircle,
  User,
  Building2,
  ArrowLeftRight,
  Briefcase,
  Users,
  ClipboardList,
} from 'lucide-react';
import Logo from './Logo';
import Button from './Button';
import Input from './Input';
import api, { clearAuthHeader } from '../services/api';
import { clearSession } from '../utils/storage';
import { getRoleLabel, isExecutiveRole } from '../utils/roles';

const SIDEBAR_LINKS = [
  { label: 'Overview', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'My Tasks', icon: ListTodo, path: '/tasks' },
  { label: 'Calendar', icon: Calendar, path: '/calendar' },
  { label: 'Projects', icon: FolderKanban, path: '/projects' },
  { label: 'Organization', icon: Building2, path: '/organization' },
  { label: 'Reports', icon: BarChart3, path: '/reports' },
];

const EMPLOYEE_LINKS = [
  { label: 'Employee Dashboard', icon: Users, path: '/employee' },
  { label: 'Pending Tasks', icon: ClipboardList, path: '/employee/pending' },
];

const MOBILE_NAV = [
  { label: 'Overview', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Tasks', icon: ListTodo, path: '/tasks' },
  { label: 'Projects', icon: FolderKanban, path: '/projects' },
  { label: 'Calendar', icon: Calendar, path: '/calendar' },
];

const getInitials = (user) => {
  if (!user) return 'U';
  if (user.username) return user.username.slice(0, 2).toUpperCase();
  if (user.name) {
    return user.name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }
  if (user.email) return user.email[0].toUpperCase();
  return 'U';
};

const Layout = ({
  children,
  user,
  onTaskCreate,
  searchQuery,
  onSearchChange,
  hasNotifications = false,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState('');

  const effectiveSearch = onSearchChange ? searchQuery || '' : localSearch;

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local session even if the refresh-token cookie has already expired.
    }

    clearAuthHeader();
    clearSession();
    navigate('/login');
  };

  const handleNavigation = (path) => {
    navigate(path);
    setSidebarOpen(false);
  };

  const handleSearchInput = (value) => {
    if (onSearchChange) {
      onSearchChange(value);
    } else {
      setLocalSearch(value);
    }
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    if (!onSearchChange) {
      const trimmed = localSearch.trim();
      navigate(trimmed ? `/tasks?q=${encodeURIComponent(trimmed)}` : '/tasks');
    }
  };

  const isActivePath = (path) => location.pathname === path;

  return (
    <div className="min-h-screen bg-[#fafafa] font-sans text-neutral-900">
      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-neutral-200/80 bg-white transition-transform duration-300 lg:w-64 lg:max-w-none lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-5">
          <button
            type="button"
            onClick={() => handleNavigation('/dashboard')}
            className="text-left focus:outline-none"
            aria-label="Go to dashboard"
          >
            <Logo size="sm" layout="horizontal" showSubtitle={false} />
          </button>
          <button
            type="button"
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto space-y-1 px-3 py-4" aria-label="Sidebar navigation">
          {isExecutiveRole(user?.role) && (
            <button
              type="button"
              onClick={() => handleNavigation('/md')}
              className={`mb-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                location.pathname.startsWith('/md')
                  ? 'bg-[#1d5335] text-white'
                  : 'bg-[#1d5335]/10 text-[#1d5335] hover:bg-[#1d5335]/15'
              }`}
            >
              <Briefcase className="h-[18px] w-[18px] shrink-0" />
              MD Dashboard
            </button>
          )}

          {/* Employee Dashboard shortcut */}
          <button
            type="button"
            onClick={() => handleNavigation('/employee')}
            className={`mb-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
              location.pathname.startsWith('/employee')
                ? 'bg-blue-600 text-white'
                : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
            }`}
          >
            <Users className="h-[18px] w-[18px] shrink-0" />
            Employee Dashboard
          </button>

          {/* Employee sub-links when inside /employee */}
          {location.pathname.startsWith('/employee') && (
            <div className="mb-1 ml-2 space-y-0.5 border-l-2 border-blue-200 pl-3">
              {EMPLOYEE_LINKS.map(({ label, icon: Icon, path }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleNavigation(path)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                    isActivePath(path)
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </button>
              ))}
            </div>
          )}

          <div className="my-2 border-t border-neutral-100" />
          <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-neutral-400">Personal</p>

          {SIDEBAR_LINKS.map(({ label, icon: Icon, path }) => (
            <button
              key={label}
              type="button"
              onClick={() => handleNavigation(path)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isActivePath(path)
                  ? 'bg-[#1d5335]/10 text-[#1d5335]'
                  : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
              }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {label}
            </button>
          ))}
        </nav>

        <div className="space-y-1 border-t border-neutral-100 px-3 py-4">
          {user?.role && (
            <div className="mb-2 rounded-xl bg-neutral-50 px-3 py-2">
              <p className="truncate text-xs font-semibold text-neutral-900">
                {user.username || user.email}
              </p>
              <p className="truncate text-[10px] font-medium text-[#1d5335]">
                {getRoleLabel(user.role)}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={() => handleNavigation('/dashboard-type')}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-[#1d5335]"
          >
            <ArrowLeftRight className="h-4 w-4 shrink-0" />
            Switch Dashboard
          </button>
          <Button
            variant="primary"
            fullWidth
            onClick={() => handleNavigation('/upgrade')}
            className="mb-2 h-10 text-xs"
          >
            Upgrade Plan
          </Button>
          <button
            type="button"
            onClick={() => handleNavigation('/help')}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              isActivePath('/help')
                ? 'bg-[#1d5335]/10 text-[#1d5335]'
                : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
            }`}
          >
            <HelpCircle className="h-[18px] w-[18px] shrink-0" />
            Help Center
          </button>
          <button
            type="button"
            onClick={() => handleNavigation('/profile')}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              isActivePath('/profile')
                ? 'bg-[#1d5335]/10 text-[#1d5335]'
                : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
            }`}
          >
            <User className="h-[18px] w-[18px] shrink-0" />
            Profile
          </button>
          <Button
            variant="ghost"
            onClick={handleLogout}
            icon={LogOut}
            fullWidth
            className="h-10 justify-start px-3 text-xs text-neutral-600"
          >
            Log Out
          </Button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Header */}
        <header className="sticky top-0 z-30 border-b border-neutral-200/80 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-xl p-2 text-neutral-500 hover:bg-neutral-100 lg:hidden"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form onSubmit={handleSearchSubmit} className="hidden flex-1 sm:block">
              <div className="relative max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <Input
                  name="search"
                  value={effectiveSearch}
                  onChange={(e) => handleSearchInput(e.target.value)}
                  placeholder="Search tasks..."
                  className="h-10 pl-10"
                  aria-label="Search tasks"
                />
              </div>
            </form>

            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => navigate('/notifications')}
                className={`relative rounded-xl p-2 transition-colors ${
                  isActivePath('/notifications')
                    ? 'bg-[#1d5335]/10 text-[#1d5335]'
                    : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-700'
                }`}
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {hasNotifications && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
                )}
              </button>

              {onTaskCreate && (
                <Button
                  variant="primary"
                  icon={Plus}
                  onClick={onTaskCreate}
                  className="hidden h-10 px-4 text-xs sm:inline-flex"
                >
                  New Task
                </Button>
              )}

              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1d5335] text-xs font-semibold text-white transition-opacity hover:opacity-90"
                aria-label="Profile"
              >
                {getInitials(user)}
              </button>
            </div>
          </div>

          <form onSubmit={handleSearchSubmit} className="mt-3 sm:hidden">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <Input
                name="search-mobile"
                value={effectiveSearch}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder="Search tasks..."
                className="h-10 pl-10"
                aria-label="Search tasks"
              />
            </div>
          </form>
        </header>

        {/* Content */}
        <main className="flex-1">{children}</main>

        {/* Mobile bottom nav */}
        <nav
          className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200/80 bg-white/95 px-1 py-1.5 backdrop-blur-sm sm:px-2 sm:py-2 lg:hidden"
          aria-label="Mobile navigation"
        >
          <div className="flex items-center justify-around gap-1">
            {MOBILE_NAV.map(({ label, icon: Icon, path }) => (
              <button
                key={label}
                type="button"
                onClick={() => handleNavigation(path)}
                className={`flex flex-1 flex-col items-center gap-0.5 rounded-lg px-2 py-1.5 text-[10px] font-medium transition-colors sm:px-3 ${
                  isActivePath(path) ? 'text-[#1d5335]' : 'text-neutral-400'
                }`}
              >
                <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="truncate">{label}</span>
              </button>
            ))}
            {onTaskCreate && (
              <button
                type="button"
                onClick={onTaskCreate}
                className="-mt-4 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1d5335] text-white shadow-lg shadow-[#1d5335]/25 sm:-mt-5 sm:h-12 sm:w-12"
                aria-label="New task"
              >
                <Plus className="h-5 w-5" />
              </button>
            )}
          </div>
        </nav>
      </div>
    </div>
  );
};

export default Layout;
