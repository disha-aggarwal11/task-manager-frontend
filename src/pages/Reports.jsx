import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertCircle,
  Calendar,
  Flag,
} from 'lucide-react';
import Layout from '../components/Layout';
import api from '../services/api';
import { getStoredUser, setStoredUser } from '../utils/storage';
import {
  computeTaskStats,
  getDateKey,
  getTaskPriority,
  isDueToday,
  isTaskCompleted,
} from '../utils/tasks';

const Reports = () => {
  const [user, setUser] = useState(getStoredUser);
  const [tasks, setTasks] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const [dashboardRes, tasksRes, profileRes] = await Promise.allSettled([
        api.get('/dashboard'),
        api.get('/tasks/all'),
        api.get('/profile'),
      ]);

      if (dashboardRes.status === 'fulfilled') {
        setDashboard(dashboardRes.value.data);
      }
      if (tasksRes.status === 'fulfilled' && Array.isArray(tasksRes.value.data)) {
        setTasks(tasksRes.value.data);
      }
      if (profileRes.status === 'fulfilled' && profileRes.value.data) {
        const profileData = profileRes.value.data;
        setUser(profileData);
        setStoredUser(profileData);
      }

      if (dashboardRes.status === 'rejected' && tasksRes.status === 'rejected') {
        throw dashboardRes.reason;
      }
    } catch {
      setError('Unable to load report data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const computed = computeTaskStats(tasks);
  const totalTasks = tasks.length > 0 ? computed.totalTasks : (dashboard?.totalTasks ?? 0);
  const completedTasks = tasks.length > 0 ? computed.completedTasks : (dashboard?.completedTasks ?? 0);
  const pendingTasks = tasks.length > 0 ? computed.pendingTasks : (dashboard?.pendingTasks ?? 0);
  const overdueTasks = tasks.length > 0 ? computed.overdueTasks : (dashboard?.overdueTasks ?? 0);
  const dueTodayTasks = computed.dueTodayTasks;

  const getWeeklyData = () => {
    const today = new Date();
    const weekDays = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateKey = getDateKey(date);

      const dayTasks = tasks.filter((task) => task.dueDate === dateKey);
      const completed = dayTasks.filter(isTaskCompleted).length;

      weekDays.push({
        day: date.toLocaleDateString('en-US', { weekday: 'short' }),
        date: date.getDate(),
        completed,
        total: dayTasks.length,
      });
    }

    return weekDays;
  };

  const getPriorityBreakdown = () => {
    const activeTasks = tasks.filter((task) => !isTaskCompleted(task));
    const high = activeTasks.filter((task) => getTaskPriority(task) === 'HIGH' || getTaskPriority(task) === 'VERY_HIGH').length;
    const medium = activeTasks.filter((task) => getTaskPriority(task) === 'MEDIUM').length;
    const low = activeTasks.filter((task) => getTaskPriority(task) === 'LOW').length;
    return { high, medium, low, total: high + medium + low };
  };

  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const weeklyData = getWeeklyData();
  const priorityBreakdown = getPriorityBreakdown();
  const maxWeeklyTasks = Math.max(...weeklyData.map((d) => d.total), 1);
  const hasNotifications =
    overdueTasks > 0 || tasks.some((task) => !isTaskCompleted(task) && isDueToday(task.dueDate));

  const stats = [
    {
      label: 'Completion Rate',
      value: `${completionRate}%`,
      icon: CheckCircle2,
      color: 'text-[#1d5335]',
      bg: 'bg-[#1d5335]/10',
      subtitle: `${completedTasks} of ${totalTasks} done`,
      subtitleClass: 'text-[#1d5335]',
    },
    {
      label: 'Active Tasks',
      value: pendingTasks,
      icon: Clock,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
      subtitle: `${dueTodayTasks} due today`,
      subtitleClass: 'text-neutral-500',
    },
    {
      label: 'Overdue Tasks',
      value: overdueTasks,
      icon: AlertCircle,
      color: 'text-red-600',
      bg: 'bg-red-50',
      subtitle: overdueTasks > 0 ? 'Needs attention' : 'All caught up',
      subtitleClass: overdueTasks > 0 ? 'text-red-600' : 'text-[#1d5335]',
    },
    {
      label: 'High Priority',
      value: priorityBreakdown.high,
      icon: Flag,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      subtitle: `${priorityBreakdown.total} active total`,
      subtitleClass: 'text-neutral-500',
    },
  ];

  const weeklyCompleted = weeklyData.reduce((sum, day) => sum + day.completed, 0);
  const weeklyTotal = weeklyData.reduce((sum, day) => sum + day.total, 0);

  return (
    <Layout user={user} hasNotifications={hasNotifications}>
      <div className="space-y-4 p-3 pb-20 sm:space-y-6 sm:p-6 lg:pb-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">Reports & Analytics</h1>
            <p className="mt-1 text-sm text-neutral-500">
              Live insights calculated from your tasks
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-medium text-neutral-600">
            <TrendingUp className="h-3.5 w-3.5 text-[#1d5335]" />
            {weeklyCompleted}/{weeklyTotal} tasks completed in the last 7 days
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-[16px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {stats.map(({ label, value, icon: Icon, color, bg, subtitle, subtitleClass }) => (
            <div
              key={label}
              className="rounded-[16px] border border-neutral-200/80 bg-white p-4 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                    {label}
                  </p>
                  <p className="mt-1 text-xl font-bold text-neutral-900 sm:text-2xl">
                    {isLoading ? '—' : value}
                  </p>
                  {!isLoading && (
                    <p className={`mt-1 text-[11px] font-medium ${subtitleClass}`}>{subtitle}</p>
                  )}
                </div>
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10 ${bg}`}>
                  <Icon className={`h-4 w-4 sm:h-5 sm:w-5 ${color}`} />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
          {/* Weekly Activity */}
          <section className="rounded-[20px] border border-neutral-200/80 bg-white p-4 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-5 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-neutral-900">Weekly Activity (Due Dates)</h2>
              <BarChart3 className="h-4 w-4 text-neutral-400" />
            </div>

            {isLoading && <p className="text-sm text-neutral-500">Loading activity...</p>}

            {!isLoading && (
              <div className="space-y-4">
                <div className="flex items-end justify-between gap-2">
                  {weeklyData.map((day, index) => {
                    const pendingCount = day.total - day.completed;
                    return (
                      <div key={index} className="flex flex-1 flex-col items-center gap-2">
                        <div className="relative w-full">
                          <div className="flex h-32 w-full flex-col justify-end">
                            {day.total > 0 ? (
                              <div className="flex h-full w-full flex-col justify-end gap-0.5">
                                {pendingCount > 0 && (
                                  <div
                                    className="w-full rounded-t-lg bg-neutral-200"
                                    style={{
                                      height: `${(pendingCount / maxWeeklyTasks) * 100}%`,
                                      minHeight: '6px',
                                    }}
                                    title={`${pendingCount} pending`}
                                  />
                                )}
                                {day.completed > 0 && (
                                  <div
                                    className={`w-full bg-[#1d5335] ${pendingCount === 0 ? 'rounded-t-lg' : ''}`}
                                    style={{
                                      height: `${(day.completed / maxWeeklyTasks) * 100}%`,
                                      minHeight: '6px',
                                    }}
                                    title={`${day.completed} completed`}
                                  />
                                )}
                              </div>
                            ) : (
                              <div className="h-1 w-full rounded-lg bg-neutral-100" />
                            )}
                          </div>
                        </div>
                        <div className="text-center">
                          <p className="text-[10px] font-medium text-neutral-900">{day.day}</p>
                          <p className="text-[10px] text-neutral-400">{day.date}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-center gap-4 border-t border-neutral-100 pt-4 text-xs">
                  <div className="flex items-center gap-1.5">
                    <div className="h-2 w-2 rounded-full bg-[#1d5335]" />
                    <span className="text-neutral-600">Completed</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="h-2 w-2 rounded-full bg-neutral-200" />
                    <span className="text-neutral-600">Pending</span>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Priority Breakdown */}
          <section className="rounded-[20px] border border-neutral-200/80 bg-white p-4 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-5">
            <h2 className="mb-4 text-base font-semibold text-neutral-900">Priority Breakdown</h2>

            {isLoading && <p className="text-sm text-neutral-500">Loading priorities...</p>}

            {!isLoading && (
              <div className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-red-700">High Priority</span>
                      <span className="font-semibold text-red-700">{priorityBreakdown.high}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-red-50">
                      <div
                        className="h-full rounded-full bg-red-500"
                        style={{
                          width:
                            priorityBreakdown.total > 0
                              ? `${(priorityBreakdown.high / priorityBreakdown.total) * 100}%`
                              : '0%',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-amber-700">Medium Priority</span>
                      <span className="font-semibold text-amber-700">{priorityBreakdown.medium}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-amber-50">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{
                          width:
                            priorityBreakdown.total > 0
                              ? `${(priorityBreakdown.medium / priorityBreakdown.total) * 100}%`
                              : '0%',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-blue-700">Low Priority</span>
                      <span className="font-semibold text-blue-700">{priorityBreakdown.low}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-blue-50">
                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{
                          width:
                            priorityBreakdown.total > 0
                              ? `${(priorityBreakdown.low / priorityBreakdown.total) * 100}%`
                              : '0%',
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg bg-neutral-50 p-3 text-center">
                  <p className="text-xs text-neutral-500">Total Active Tasks</p>
                  <p className="mt-1 text-2xl font-bold text-neutral-900">{priorityBreakdown.total}</p>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Task Summary */}
        <section className="rounded-[20px] border border-neutral-200/80 bg-white p-4 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-5">
          <h2 className="mb-4 text-base font-semibold text-neutral-900">Task Summary</h2>

          {isLoading && <p className="text-sm text-neutral-500">Loading summary...</p>}

          {!isLoading && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex items-center gap-3 rounded-lg border border-neutral-100 p-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
                  <Calendar className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs text-neutral-500">Total Tasks</p>
                  <p className="text-lg font-bold text-neutral-900">{totalTasks}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-lg border border-neutral-100 p-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1d5335]/10">
                  <CheckCircle2 className="h-5 w-5 text-[#1d5335]" />
                </div>
                <div>
                  <p className="text-xs text-neutral-500">Completed</p>
                  <p className="text-lg font-bold text-neutral-900">{completedTasks}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-lg border border-neutral-100 p-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50">
                  <Clock className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-xs text-neutral-500">Pending</p>
                  <p className="text-lg font-bold text-neutral-900">{pendingTasks}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-lg border border-neutral-100 p-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-xs text-neutral-500">Overdue</p>
                  <p className="text-lg font-bold text-neutral-900">{overdueTasks}</p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
};

export default Reports;
