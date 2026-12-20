import { useCallback, useEffect, useState } from 'react';
import {
  ListTodo,
  Calendar,
  Plus,
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import Layout from '../components/Layout';
import Button from '../components/Button';
import Input from '../components/Input';
import api from '../services/api';
import { getStoredUser, setStoredUser } from '../utils/storage';
import {
  formatDueDate,
  getApiErrorMessage,
  getDateKey,
  getPriorityBadgeClass,
  getTaskPriority,
  isDueToday,
  isOverdue,
  isTaskCompleted,
} from '../utils/tasks';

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
  priority: 'MEDIUM',
  completed: false,
};

const getDisplayName = (user) => {
  if (!user) return 'User';
  if (typeof user === 'string') return user.includes('@') ? user.split('@')[0] : user;
  if (user.username) return user.username;
  if (user.name) return user.name.split(' ')[0];
  if (user.email) return user.email.split('@')[0];
  return 'User';
};

const formatToday = () =>
  new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

const getWeeklyProgress = (tasks) => {
  const today = new Date();
  const startOfWeek = new Date(today);
  const daysSinceMonday = (today.getDay() + 6) % 7;
  startOfWeek.setDate(today.getDate() - daysSinceMonday);
  startOfWeek.setHours(0, 0, 0, 0);

  const completedByDate = tasks
    .filter((task) => isTaskCompleted(task) && task.dueDate)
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

const Dashboard = () => {
  const [user, setUser] = useState(getStoredUser);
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

      if (dashboardRes.status === 'fulfilled' && dashboardRes.value.data) {
        setDashboard(dashboardRes.value.data);
      }
      if (tasksRes.status === 'fulfilled' && Array.isArray(tasksRes.value.data)) {
        setTasks(tasksRes.value.data);
      }
      if (profileRes.status === 'fulfilled' && profileRes.value.data) {
        const profileData = profileRes.value.data;
        setUser((prev) => {
          const merged = { ...(prev || {}), ...profileData };
          setStoredUser(merged);
          return merged;
        });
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
    if (!taskActionSuccess) return;
    const t = window.setTimeout(() => setTaskActionSuccess(''), 3000);
    return () => window.clearTimeout(t);
  }, [taskActionSuccess]);

  useEffect(() => {
    const loadTimer = window.setTimeout(() => {
      loadDashboard();
    }, 0);

    return () => window.clearTimeout(loadTimer);
  }, [loadDashboard]);

  const openTaskModal = (task = null) => {
    setEditingTask(task);
    setTaskForm(
      task
        ? {
            title: task.title,
            description: task.description,
            dueDate: task.dueDate || '',
            priority: getTaskPriority(task),
            completed: isTaskCompleted(task),
          }
        : EMPTY_TASK_FORM
    );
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
      priority: taskForm.priority,
      completed: taskForm.completed,
      status: taskForm.completed ? 'COMPLETED' : 'PENDING',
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
    const nextCompleted = !isTaskCompleted(task);
    setIsTaskSaving(true);
    setTaskActionError('');

    try {
      await api.patch(`/tasks/${task.id}`, {
        title: task.title,
        description: task.description,
        dueDate: task.dueDate || null,
        priority: getTaskPriority(task),
        completed: nextCompleted,
        status: nextCompleted ? 'COMPLETED' : 'PENDING',
      });
      setTaskActionSuccess(nextCompleted ? 'Task completed successfully.' : 'Task marked as pending.');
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

  const recentTasks = [...tasks]
    .sort((firstTask, secondTask) => secondTask.id - firstTask.id)
    .map((task) => ({
      ...task,
      completed: isTaskCompleted(task),
      priority: getTaskPriority(task),
      dueDateLabel: formatDueDate(task.dueDate),
    }));

  const filteredTasks = recentTasks.filter((task) => {
    const normalizedSearch = searchQuery.toLowerCase();
    const matchesSearch =
      !normalizedSearch ||
      task.title.toLowerCase().includes(normalizedSearch) ||
      task.description?.toLowerCase().includes(normalizedSearch);

    if (!matchesSearch) return false;

    switch (activeFilter) {
      case 'Pending':
        return !task.completed;
      case 'Completed':
        return task.completed;
      case 'High Priority':
        return task.priority === 'HIGH' || task.priority === 'VERY_HIGH';
      case 'Due Today':
        return isDueToday(task.dueDate);
      default:
        return true;
    }
  });

  const calculatedTotal = tasks.length;
  const calculatedCompleted = tasks.filter(isTaskCompleted).length;
  const calculatedPending = calculatedTotal - calculatedCompleted;
  const calculatedOverdue = tasks.filter(isOverdue).length;

  const stats = {
    totalTasks: tasks.length > 0 ? calculatedTotal : (dashboard?.totalTasks ?? 0),
    completedTasks: tasks.length > 0 ? calculatedCompleted : (dashboard?.completedTasks ?? 0),
    pendingTasks: tasks.length > 0 ? calculatedPending : (dashboard?.pendingTasks ?? 0),
    overdueTasks: tasks.length > 0 ? calculatedOverdue : (dashboard?.overdueTasks ?? 0),
  };

  const hasNotifications =
    stats.overdueTasks > 0 ||
    tasks.some((task) => !isTaskCompleted(task) && isDueToday(task.dueDate));

  const progressPercent = stats.totalTasks
    ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
    : 0;

  const upcomingTasks = dashboard?.upcomingTasks?.length
    ? dashboard.upcomingTasks
    : tasks
        .filter((task) => !isTaskCompleted(task) && task.dueDate)
        .sort((a, b) => (a.dueDate > b.dueDate ? 1 : -1))
        .slice(0, 5);

  const weeklyProgress = getWeeklyProgress(tasks);

  return (
    <Layout
      user={user}
      onTaskCreate={() => openTaskModal()}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      hasNotifications={hasNotifications}
    >
      <div className="space-y-4 p-3 pb-20 sm:space-y-6 sm:p-6 lg:pb-6">
        {/* Welcome */}
        <section className="flex flex-col gap-3 rounded-[20px] border border-neutral-200/80 bg-white p-4 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-6">
          <div className="space-y-1">
            <p className="text-xs font-medium text-neutral-500 sm:text-sm">{formatToday()}</p>
            <h1 className="text-lg font-semibold tracking-tight text-neutral-900 sm:text-xl lg:text-2xl">
              Welcome back, {getDisplayName(user)}
            </h1>
            <p className="text-xs text-neutral-500 sm:text-sm">
              You have {stats.pendingTasks} pending {stats.pendingTasks === 1 ? 'task' : 'tasks'} needing attention.
            </p>
          </div>
          <Button
            variant="primary"
            icon={Plus}
            onClick={() => openTaskModal()}
            className="h-9 shrink-0 px-4 text-xs sm:h-10 sm:px-5"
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
        <section className="grid grid-cols-1 gap-3 xs:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {STAT_CONFIG.map(({ label, key, icon: Icon, color, bg }) => (
            <div
              key={label}
              className="rounded-[16px] border border-neutral-200/80 bg-white p-4 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium uppercase tracking-wide text-neutral-500 sm:text-[10px] lg:text-xs">
                    {label}
                  </p>
                  <p className="mt-1 text-xl font-bold text-neutral-900 sm:text-2xl">
                    {isLoadingDashboard ? '—' : stats[key] ?? 0}
                  </p>
                </div>
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${bg}`}>
                  <Icon className={`h-4 w-4 sm:h-5 sm:w-5 ${color}`} />
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* Filters */}
        <section className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {TASK_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors sm:px-4 sm:py-2 sm:text-xs ${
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
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
          {/* Recent Tasks */}
          <section className="space-y-3 lg:col-span-2">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
              <h2 className="text-sm font-semibold text-neutral-900 sm:text-base">Tasks</h2>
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

              {!isLoadingDashboard &&
                !dashboardError &&
                filteredTasks.map((task) => (
                  <article
                    key={task.id}
                    className="rounded-[16px] border border-neutral-200/80 bg-white p-3 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-[0_4px_12px_-4px_rgba(0,0,0,0.08)] sm:p-4"
                  >
                    <div className="flex items-start gap-2 sm:gap-3">
                      <button
                        type="button"
                        onClick={() => updateTaskCompletion(task)}
                        disabled={isTaskSaving}
                        aria-label={
                          task.completed
                            ? `Mark ${task.title} as pending`
                            : `Mark ${task.title} as completed`
                        }
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          task.completed
                            ? 'border-[#1d5335] bg-[#1d5335] text-white'
                            : 'border-neutral-300 bg-white'
                        }`}
                      >
                        {task.completed && <CheckCircle2 className="h-3.5 w-3.5" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2 sm:gap-3">
                          <h3
                            className={`text-sm font-semibold leading-snug ${
                              task.completed ? 'text-neutral-400 line-through' : 'text-neutral-900'
                            }`}
                          >
                            {task.title}
                          </h3>
                          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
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
                        <p className="mt-0.5 text-xs leading-relaxed text-neutral-500">
                          {task.description || 'No description provided.'}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-neutral-400 sm:gap-3">
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase ${getPriorityBadgeClass(
                              task.priority
                            )}`}
                          >
                            {task.priority}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <span className="whitespace-nowrap">{task.dueDateLabel}</span>
                          </span>
                          <span
                            className={`font-medium ${
                              task.completed
                                ? 'text-[#1d5335]'
                                : isOverdue(task)
                                  ? 'text-red-600'
                                  : 'text-amber-600'
                            }`}
                          >
                            {task.completed ? 'Completed' : isOverdue(task) ? 'Overdue' : 'Pending'}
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
          <div className="space-y-4 sm:space-y-6">
            {/* Upcoming Deadlines */}
            <section className="rounded-[16px] border border-neutral-200/80 bg-white p-4 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-5">
              <h2 className="mb-3 text-sm font-semibold text-neutral-900 sm:mb-4 sm:text-base">
                Upcoming Deadlines
              </h2>
              <div className="space-y-4">
                {isLoadingDashboard && (
                  <p className="text-sm text-neutral-500">Loading deadlines...</p>
                )}

                {!isLoadingDashboard && dashboardError && (
                  <p className="text-sm text-neutral-500">{dashboardError}</p>
                )}

                {!isLoadingDashboard &&
                  !dashboardError &&
                  upcomingTasks.map((task, index) => (
                    <div key={task.id} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <div
                          className={`h-2.5 w-2.5 rounded-full ${
                            isDueToday(task.dueDate)
                              ? 'bg-[#1d5335]'
                              : isOverdue(task)
                                ? 'bg-red-500'
                                : 'bg-neutral-300'
                          }`}
                        />
                        {index < upcomingTasks.length - 1 && (
                          <div className="mt-1 w-px flex-1 bg-neutral-200" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 pb-3">
                        <p className="text-sm font-medium text-neutral-900">{task.title}</p>
                        <p className="text-xs text-neutral-500">
                          {isOverdue(task) ? 'Overdue' : 'Due'} · {formatDueDate(task.dueDate)}
                        </p>
                      </div>
                    </div>
                  ))}

                {!isLoadingDashboard && !dashboardError && upcomingTasks.length === 0 && (
                  <p className="text-sm text-neutral-500">No upcoming deadlines.</p>
                )}
              </div>
            </section>

            {/* Progress */}
            <section className="rounded-[16px] border border-neutral-200/80 bg-white p-4 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-5">
              <div className="mb-3 flex items-center justify-between sm:mb-4">
                <h2 className="text-sm font-semibold text-neutral-900 sm:text-base">
                  Weekly Progress
                </h2>
                <TrendingUp className="h-4 w-4 text-[#1d5335]" />
              </div>

              <div className="mb-3 flex items-center gap-3 sm:mb-4 sm:gap-4">
                <div className="relative flex h-14 w-14 items-center justify-center sm:h-16 sm:w-16">
                  <svg className="h-14 w-14 -rotate-90 sm:h-16 sm:w-16" viewBox="0 0 36 36">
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
                  <span className="absolute text-xs font-bold text-[#1d5335] sm:text-sm">
                    {progressPercent}%
                  </span>
                </div>
                <div>
                  <p className="text-xs font-medium text-neutral-900 sm:text-sm">Tasks Completed</p>
                  <p className="text-[10px] text-neutral-500 sm:text-xs">
                    {stats.completedTasks} of {stats.totalTasks} tasks completed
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
      </div>

      {isTaskModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/30 p-0 sm:items-center sm:p-4">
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
            className="relative z-10 w-full max-w-lg rounded-t-[24px] border border-neutral-200/80 bg-white p-5 shadow-[0_-8px_40px_-12px_rgba(0,0,0,0.2)] sm:rounded-[20px] sm:p-6 sm:shadow-[0_12px_40px_-12px_rgba(0,0,0,0.2)]"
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
              <div
                role="alert"
                className="mb-4 rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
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
                <label
                  htmlFor="task-description"
                  className="mb-2 block text-sm font-medium text-neutral-700"
                >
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

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Due Date"
                  name="dueDate"
                  type="date"
                  value={taskForm.dueDate}
                  onChange={handleTaskFormChange}
                  disabled={isTaskSaving}
                />

                <div className="w-full text-left">
                  <label
                    htmlFor="task-priority"
                    className="mb-2 block text-sm font-medium text-neutral-700"
                  >
                    Priority
                  </label>
                  <select
                    id="task-priority"
                    name="priority"
                    value={taskForm.priority}
                    onChange={handleTaskFormChange}
                    disabled={isTaskSaving}
                    className="h-12 w-full rounded-[10px] border border-neutral-200 bg-white px-3.5 text-sm text-neutral-900 transition-[border-color,box-shadow] duration-200 hover:border-neutral-300 focus:border-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>
              </div>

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
    </Layout>
  );
};

export default Dashboard;
