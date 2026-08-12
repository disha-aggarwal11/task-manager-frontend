import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  HelpCircle,
  Pencil,
  Trash2,
} from 'lucide-react';
import Logo from '../components/Logo';
import Button from '../components/Button';
import Input from '../components/Input';
import api from '../services/api';

const STAT_CONFIG = [
  { label: 'Total Tasks', key: 'totalTasks', icon: ListTodo, color: 'text-blue-600', bg: 'bg-blue-50' },
  { label: 'Completed', key: 'completedTasks', icon: CheckCircle2, color: 'text-[#1d5335]', bg: 'bg-[#1d5335]/10' },
  { label: 'Pending', key: 'pendingTasks', icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
  { label: 'Overdue', key: 'overdueTasks', icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50' },
];

const TASK_FILTERS = ['All Tasks', 'Pending', 'Completed', 'High Priority', 'Due Today'];

const EMPTY_TASK_FORM = {
  title: '',
  description: '',
  dueDate: '',
  completed: false,
};

const SIDEBAR_LINKS = [
  { label: 'Overview', icon: LayoutDashboard, active: true },
  { label: 'My Tasks', icon: ListTodo, active: false },
  { label: 'Calendar', icon: Calendar, active: false },
  { label: 'Projects', icon: FolderKanban, active: false },
  { label: 'Reports', icon: BarChart3, active: false },
];

const MOBILE_NAV = [
  { label: 'Overview', icon: LayoutDashboard, active: true },
  { label: 'My Tasks', icon: ListTodo, active: false },
  { label: 'Projects', icon: FolderKanban, active: false },
  { label: 'Reports', icon: BarChart3, active: false },
];

const TAG_STYLES = {
  'HIGH PRIORITY': 'bg-red-50 text-red-700 border-red-100',
  DESIGN: 'bg-purple-50 text-purple-700 border-purple-100',
  DOCS: 'bg-blue-50 text-blue-700 border-blue-100',
  BACKEND: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  MEETING: 'bg-amber-50 text-amber-700 border-amber-100',
};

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

const getDisplayName = (user) => {
  if (!user) return 'User';
  if (user.username) return user.username;
  if (user.name) return user.name.split(' ')[0];
  if (user.email) return user.email.split('@')[0];
  return 'User';
};

const formatToday = () => {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
};

const formatDueDate = (dueDate) => {
  if (!dueDate) return 'No due date';

  return new Date(`${dueDate}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const isDueToday = (dueDate) => dueDate === getDateKey(new Date());

const getDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const getWeeklyProgress = (tasks) => {
  const today = new Date();
  const startOfWeek = new Date(today);
  const daysSinceMonday = (today.getDay() + 6) % 7;
  startOfWeek.setDate(today.getDate() - daysSinceMonday);
  startOfWeek.setHours(0, 0, 0, 0);

  const completedByDate = tasks
    .filter((task) => task.completed && task.dueDate)
    .reduce((counts, task) => {
      counts[task.dueDate] = (counts[task.dueDate] || 0) + 1;
      return counts;
    }, {});

  const week = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(startOfWeek);
    date.setDate(startOfWeek.getDate() + index);

    return {
      day: date.toLocaleDateString('en-US', { weekday: 'narrow' }),
      value: completedByDate[getDateKey(date)] || 0,
    };
  });

  const highestValue = Math.max(...week.map((entry) => entry.value), 1);

  return week.map((entry) => ({
    ...entry,
    height: (entry.value / highestValue) * 100,
  }));
};

const getApiErrorMessage = (error, fallback) => {
  const responseData = error.response?.data;

  if (typeof responseData === 'string') return responseData;
  if (responseData?.message) return responseData.message;
  if (responseData && typeof responseData === 'object') {
    return Object.values(responseData).join(' ');
  }

  return error.request ? 'Unable to connect to the server.' : fallback;
};

const Dashboard = () => {
  const navigate = useNavigate();
  const userString = localStorage.getItem('user');
  const initialUser = userString ? JSON.parse(userString) : null;
  const [user, setUser] = useState(initialUser);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All Tasks');
  const [dashboard, setDashboard] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [dashboardError, setDashboardError] = useState('');
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState(EMPTY_TASK_FORM);
  const [taskFormError, setTaskFormError] = useState('');
  const [taskActionError, setTaskActionError] = useState('');
  const [taskActionSuccess, setTaskActionSuccess] = useState('');
  const [isTaskSaving, setIsTaskSaving] = useState(false);

  const loadDashboard = useCallback(async () => {
    setIsLoadingDashboard(true);
    setDashboardError('');

    try {
      const [dashboardRes, tasksRes, profileRes] = await Promise.allSettled([
        api.get('/dashboard'),
        api.get('/tasks/all'),
        api.get('/profile'),
      ]);

      if (dashboardRes.status === 'fulfilled') {
        setDashboard(dashboardRes.value.data);
      }
      if (tasksRes.status === 'fulfilled') {
        setTasks(tasksRes.value.data);
      }
      if (profileRes.status === 'fulfilled' && profileRes.value.data) {
        const profileData = profileRes.value.data;
        setUser(profileData);
        localStorage.setItem('user', JSON.stringify(profileData));
      }

      if (dashboardRes.status === 'rejected' && tasksRes.status === 'rejected') {
        throw dashboardRes.reason;
      }
    } catch (error) {
      setDashboardError(
        error.response?.status === 401 || error.response?.status === 403
          ? 'Your session has expired. Please sign in again.'
          : 'Unable to load your dashboard. Please try again.'
      );
    } finally {
      setIsLoadingDashboard(false);
    }
  }, []);

  useEffect(() => {
    const loadTimer = window.setTimeout(() => {
      loadDashboard();
    }, 0);

    return () => window.clearTimeout(loadTimer);
  }, [loadDashboard]);

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear the local session even if the refresh-token cookie has already expired.
    }

    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const openTaskModal = (task = null) => {
    setEditingTask(task);
    setTaskForm(task
      ? {
          title: task.title,
          description: task.description,
          dueDate: task.dueDate || '',
          completed: task.completed,
        }
      : EMPTY_TASK_FORM);
    setTaskFormError('');
    setTaskActionError('');
    setIsTaskModalOpen(true);
  };

  const closeTaskModal = () => {
    if (isTaskSaving) return;
    setIsTaskModalOpen(false);
    setEditingTask(null);
    setTaskFormError('');
  };

  const handleTaskFormChange = (event) => {
    const { name, value, checked, type } = event.target;
    setTaskForm((currentTask) => ({
      ...currentTask,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleTaskSubmit = async (event) => {
    event.preventDefault();

    if (!taskForm.title.trim() || !taskForm.description.trim()) {
      setTaskFormError('Title and description are required.');
      return;
    }

    const taskPayload = {
      title: taskForm.title.trim(),
      description: taskForm.description.trim(),
      dueDate: taskForm.dueDate || null,
      completed: taskForm.completed,
    };

    setIsTaskSaving(true);
    setTaskFormError('');
    setTaskActionError('');

    try {
      if (editingTask) {
        await api.patch(`/tasks/${editingTask.id}`, taskPayload);
        setTaskActionSuccess('Task updated successfully.');
      } else {
        await api.post('/tasks', taskPayload);
        setTaskActionSuccess('Task created successfully.');
      }

      setIsTaskModalOpen(false);
      setEditingTask(null);
      await loadDashboard();
    } catch (error) {
      setTaskFormError(getApiErrorMessage(error, 'Unable to save the task.'));
    } finally {
      setIsTaskSaving(false);
    }
  };

  const updateTaskCompletion = async (task) => {
    setIsTaskSaving(true);
    setTaskActionError('');

    try {
      await api.patch(`/tasks/${task.id}`, {
        title: task.title,
        description: task.description,
        dueDate: task.dueDate || null,
        completed: !task.completed,
      });
      setTaskActionSuccess(task.completed ? 'Task marked as pending.' : 'Task completed successfully.');
      await loadDashboard();
    } catch (error) {
      setTaskActionError(getApiErrorMessage(error, 'Unable to update the task.'));
    } finally {
      setIsTaskSaving(false);
    }
  };

  const deleteTask = async (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;

    setIsTaskSaving(true);
    setTaskActionError('');

    try {
      await api.delete(`/tasks/${task.id}`);
      setTaskActionSuccess('Task deleted successfully.');
      await loadDashboard();
    } catch (error) {
      setTaskActionError(getApiErrorMessage(error, 'Unable to delete the task.'));
    } finally {
      setIsTaskSaving(false);
    }
  };

  const recentTasks = [...tasks].sort((firstTask, secondTask) => secondTask.id - firstTask.id).map((task) => ({
    ...task,
    dueDateLabel: formatDueDate(task.dueDate),
    status: task.completed ? 'completed' : 'pending',
    tags: [],
  }));

  const filteredTasks = recentTasks.filter((task) => {
    const matchesSearch =
      !searchQuery ||
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description?.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    switch (activeFilter) {
      case 'Pending':
        return !task.completed && task.status === 'pending';
      case 'Completed':
        return task.completed;
      case 'High Priority':
        return task.tags.includes('HIGH PRIORITY');
      case 'Due Today':
        return isDueToday(task.dueDate);
      default:
        return true;
    }
  });

  const totalTasks = dashboard?.totalTasks ?? 0;
  const completedTasks = dashboard?.completedTasks ?? 0;
  const progressPercent = totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const upcomingTasks = dashboard?.upcomingTasks ?? [];
  const weeklyProgress = getWeeklyProgress(tasks);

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
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-neutral-200/80 bg-white transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-5">
          <Logo size="sm" layout="horizontal" showSubtitle={false} />
          <button
            type="button"
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {SIDEBAR_LINKS.map(({ label, icon: Icon, active }) => (
            <button
              key={label}
              type="button"
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                active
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
          <Button variant="primary" fullWidth className="mb-2 h-10 text-xs">
            Upgrade Plan
          </Button>
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-900"
          >
            <HelpCircle className="h-[18px] w-[18px] shrink-0" />
            Help Center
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

            <div className="hidden flex-1 sm:block">
              <div className="relative max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <Input
                  name="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks..."
                  className="h-10 pl-10"
                  aria-label="Search tasks"
                />
              </div>
            </div>

            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                className="rounded-xl p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-700 sm:hidden"
                aria-label="Search"
              >
                <Search className="h-5 w-5" />
              </button>

              <button
                type="button"
                className="relative rounded-xl p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
              </button>

              <Button
                variant="primary"
                icon={Plus}
                onClick={() => openTaskModal()}
                className="hidden h-10 px-4 text-xs sm:inline-flex"
              >
                New Task
              </Button>

              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1d5335] text-xs font-semibold text-white">
                {getInitials(user)}
              </div>
            </div>
          </div>

          <div className="mt-3 sm:hidden">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <Input
                name="search-mobile"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks..."
                className="h-10 pl-10"
                aria-label="Search tasks"
              />
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 space-y-6 p-4 pb-24 sm:p-6 lg:pb-6">
          {/* Welcome */}
          <section className="flex flex-col gap-4 rounded-[20px] border border-neutral-200/80 bg-white p-5 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="space-y-1">
              <p className="text-sm font-medium text-neutral-500">{formatToday()}</p>
              <h1 className="text-xl font-semibold tracking-tight text-neutral-900 sm:text-2xl">
                Welcome back, {getDisplayName(user)}
              </h1>
              <p className="text-sm text-neutral-500">
                You have {dashboard?.pendingTasks ?? 0} pending tasks needing attention today.
              </p>
            </div>
            <Button
              variant="primary"
              icon={Plus}
              onClick={() => openTaskModal()}
              className="h-10 shrink-0 px-5 text-xs"
            >
              Create Task
            </Button>
          </section>

          {taskActionSuccess && (
            <div
              role="status"
              className="rounded-[16px] border border-[#1d5335]/20 bg-[#1d5335]/5 px-4 py-3 text-sm text-[#1d5335]"
            >
              {taskActionSuccess}
            </div>
          )}

          {taskActionError && (
            <div
              role="alert"
              className="rounded-[16px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {taskActionError}
            </div>
          )}

          {/* Stats */}
          <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {STAT_CONFIG.map(({ label, key, icon: Icon, color, bg }) => (
              <div
                key={label}
                className="rounded-[16px] border border-neutral-200/80 bg-white p-4 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                      {label}
                    </p>
                    <p className="mt-1 text-2xl font-bold text-neutral-900">
                      {isLoadingDashboard ? '—' : dashboard?.[key] ?? 0}
                    </p>
                  </div>
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${bg}`}>
                    <Icon className={`h-5 w-5 ${color}`} />
                  </div>
                </div>
              </div>
            ))}
          </section>

          {/* Filters */}
          <section className="flex gap-2 overflow-x-auto pb-1">
            {TASK_FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setActiveFilter(filter)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                  activeFilter === filter
                    ? 'bg-[#1d5335] text-white shadow-sm'
                    : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-neutral-900'
                }`}
              >
                {filter}
              </button>
            ))}
          </section>

          {/* Tasks + Sidebar widgets */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Recent Tasks */}
            <section className="space-y-3 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-neutral-900">Tasks</h2>
                <span className="text-xs text-neutral-500">{filteredTasks.length} tasks</span>
              </div>

              <div className="space-y-3">
                {isLoadingDashboard && (
                  <div className="rounded-[16px] border border-dashed border-neutral-200 bg-white p-8 text-center">
                    <p className="text-sm text-neutral-500">Loading tasks...</p>
                  </div>
                )}

                {!isLoadingDashboard && dashboardError && (
                  <div className="rounded-[16px] border border-dashed border-neutral-200 bg-white p-8 text-center">
                    <p className="text-sm text-neutral-500">{dashboardError}</p>
                    <Button variant="ghost" onClick={loadDashboard} className="mt-3 text-xs">
                      Try Again
                    </Button>
                  </div>
                )}

                {!isLoadingDashboard && !dashboardError && filteredTasks.map((task) => (
                  <article
                    key={task.id}
                    className="rounded-[16px] border border-neutral-200/80 bg-white p-4 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-[0_4px_12px_-4px_rgba(0,0,0,0.08)]"
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => updateTaskCompletion(task)}
                        disabled={isTaskSaving}
                        aria-label={task.completed ? `Mark ${task.title} as pending` : `Mark ${task.title} as completed`}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          task.completed
                            ? 'border-[#1d5335] bg-[#1d5335] text-white'
                            : 'border-neutral-300 bg-white'
                        }`}
                      >
                        {task.completed && <CheckCircle2 className="h-3.5 w-3.5" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <h3
                            className={`text-sm font-semibold ${
                              task.completed ? 'text-neutral-400 line-through' : 'text-neutral-900'
                            }`}
                          >
                            {task.title}
                          </h3>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openTaskModal(task)}
                              disabled={isTaskSaving}
                              className="rounded-md p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700"
                              aria-label={`Edit ${task.title}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteTask(task)}
                              disabled={isTaskSaving}
                              className="rounded-md p-1 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600"
                              aria-label={`Delete ${task.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="mt-0.5 text-xs text-neutral-500">
                          {task.description || 'No description provided.'}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {task.tags.map((tag) => (
                            <span
                              key={tag}
                              className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                                TAG_STYLES[tag] || 'bg-neutral-50 text-neutral-600 border-neutral-100'
                              }`}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <div className="mt-2 flex items-center gap-3 text-xs text-neutral-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {task.dueDateLabel}
                          </span>
                          <span
                            className={`font-medium capitalize ${
                              task.completed
                                ? 'text-[#1d5335]'
                                : task.status === 'in-progress'
                                  ? 'text-blue-600'
                                  : 'text-amber-600'
                            }`}
                          >
                            {task.completed ? 'Completed' : task.status.replace('-', ' ')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}

                {!isLoadingDashboard && !dashboardError && filteredTasks.length === 0 && (
                  <div className="rounded-[16px] border border-dashed border-neutral-200 bg-white p-8 text-center">
                    <p className="text-sm text-neutral-500">No tasks match your current filter.</p>
                  </div>
                )}
              </div>
            </section>

            {/* Right column */}
            <div className="space-y-6">
              {/* Upcoming Deadlines */}
              <section className="rounded-[16px] border border-neutral-200/80 bg-white p-5 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)]">
                <h2 className="mb-4 text-base font-semibold text-neutral-900">Upcoming Deadlines</h2>
                <div className="space-y-4">
                  {isLoadingDashboard && (
                    <p className="text-sm text-neutral-500">Loading deadlines...</p>
                  )}

                  {!isLoadingDashboard && dashboardError && (
                    <p className="text-sm text-neutral-500">{dashboardError}</p>
                  )}

                  {!isLoadingDashboard && !dashboardError && upcomingTasks.map((task, index) => {
                    const item = {
                      time: 'Due',
                      date: formatDueDate(task.dueDate),
                    };

                    return (
                    <div key={task.id} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <div
                          className={`h-2.5 w-2.5 rounded-full ${
                            isDueToday(task.dueDate) ? 'bg-[#1d5335]' : 'bg-neutral-300'
                          }`}
                        />
                        {index < upcomingTasks.length - 1 && (
                          <div className="mt-1 w-px flex-1 bg-neutral-200" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 pb-3">
                        <p className="text-sm font-medium text-neutral-900">{task.title}</p>
                        <p className="text-xs text-neutral-500">
                          {item.time} · {item.date}
                        </p>
                      </div>
                    </div>
                    );
                  })}

                  {!isLoadingDashboard && !dashboardError && upcomingTasks.length === 0 && (
                    <p className="text-sm text-neutral-500">No upcoming deadlines.</p>
                  )}
                </div>
              </section>

              {/* Progress */}
              <section className="rounded-[16px] border border-neutral-200/80 bg-white p-5 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)]">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-neutral-900">Weekly Progress</h2>
                  <TrendingUp className="h-4 w-4 text-[#1d5335]" />
                </div>

                <div className="mb-4 flex items-center gap-4">
                  <div className="relative flex h-16 w-16 items-center justify-center">
                    <svg className="h-16 w-16 -rotate-90" viewBox="0 0 36 36">
                      <circle
                        cx="18"
                        cy="18"
                        r="15.5"
                        fill="none"
                        stroke="#f0f0f0"
                        strokeWidth="3"
                      />
                      <circle
                        cx="18"
                        cy="18"
                        r="15.5"
                        fill="none"
                        stroke="#1d5335"
                        strokeWidth="3"
                        strokeDasharray={`${progressPercent} 100`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute text-sm font-bold text-[#1d5335]">
                      {progressPercent}%
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-neutral-900">Tasks Completed</p>
                    <p className="text-xs text-neutral-500">
                      {completedTasks} of {totalTasks} tasks completed
                    </p>
                  </div>
                </div>

                <div className="mb-2 h-2 overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className="h-full rounded-full bg-[#1d5335] transition-all"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>

                <div className="flex items-end justify-between gap-1 pt-2">
                  {weeklyProgress.map((entry, i) => (
                    <div key={i} className="flex flex-1 flex-col items-center gap-1">
                      <div
                        className="w-full max-w-[28px] rounded-sm bg-[#1d5335]/15"
                        style={{ height: `${entry.value ? Math.max(entry.height * 0.5, 8) : 4}px` }}
                      >
                        <div
                          className="w-full rounded-sm bg-[#1d5335]"
                          style={{ height: `${entry.height * 0.5}px` }}
                        />
                      </div>
                      <span className="text-[10px] font-medium text-neutral-400">{entry.day}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </main>

        {isTaskModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-end bg-black/30 p-4 sm:items-center sm:justify-center">
            <button
              type="button"
              className="absolute inset-0 cursor-default"
              onClick={closeTaskModal}
              aria-label="Close task form"
            />
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="task-form-title"
              className="relative z-10 w-full max-w-lg rounded-[20px] border border-neutral-200/80 bg-white p-5 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.2)] sm:p-6"
            >
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 id="task-form-title" className="text-lg font-semibold text-neutral-900">
                    {editingTask ? 'Edit Task' : 'Create Task'}
                  </h2>
                  <p className="mt-1 text-sm text-neutral-500">
                    {editingTask ? 'Update the details for this task.' : 'Add a task to your list.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeTaskModal}
                  disabled={isTaskSaving}
                  className="rounded-xl p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-600"
                  aria-label="Close task form"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {taskFormError && (
                <div role="alert" className="mb-4 rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  {taskFormError}
                </div>
              )}

              <form onSubmit={handleTaskSubmit} className="space-y-4">
                <Input
                  label="Title"
                  name="title"
                  value={taskForm.title}
                  onChange={handleTaskFormChange}
                  placeholder="What needs to be done?"
                  disabled={isTaskSaving}
                  required
                />

                <div className="w-full text-left">
                  <label htmlFor="task-description" className="mb-2 block text-sm font-medium text-neutral-700">
                    Description<span className="ml-0.5 text-[#d94343]">*</span>
                  </label>
                  <textarea
                    id="task-description"
                    name="description"
                    value={taskForm.description}
                    onChange={handleTaskFormChange}
                    placeholder="Add task details"
                    disabled={isTaskSaving}
                    required
                    rows={3}
                    className="w-full resize-none rounded-[10px] border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 transition-[border-color,box-shadow] duration-200 hover:border-neutral-300 focus:border-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>

                <Input
                  label="Due Date"
                  name="dueDate"
                  type="date"
                  value={taskForm.dueDate}
                  onChange={handleTaskFormChange}
                  disabled={isTaskSaving}
                />

                {editingTask && (
                  <label className="flex items-center gap-2.5 text-sm font-medium text-neutral-700">
                    <input
                      type="checkbox"
                      name="completed"
                      checked={taskForm.completed}
                      onChange={handleTaskFormChange}
                      disabled={isTaskSaving}
                      className="h-4 w-4 rounded border-neutral-300 text-[#1d5335] focus:ring-[#1d5335]/20"
                    />
                    Mark as completed
                  </label>
                )}

                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                  <Button variant="ghost" onClick={closeTaskModal} disabled={isTaskSaving} className="h-10">
                    Cancel
                  </Button>
                  <Button type="submit" isLoading={isTaskSaving} loadingText="Saving..." className="h-10">
                    {editingTask ? 'Save Changes' : 'Create Task'}
                  </Button>
                </div>
              </form>
            </section>
          </div>
        )}

        {/* Mobile bottom nav */}
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200/80 bg-white px-2 py-2 lg:hidden">
          <div className="flex items-center justify-around">
            {MOBILE_NAV.map(({ label, icon: Icon, active }) => (
              <button
                key={label}
                type="button"
                className={`flex flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 text-[10px] font-medium ${
                  active ? 'text-[#1d5335]' : 'text-neutral-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => openTaskModal()}
              className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#1d5335] text-white shadow-lg shadow-[#1d5335]/25"
              aria-label="New task"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
};

export default Dashboard;
