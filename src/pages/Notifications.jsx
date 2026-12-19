import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  AlertCircle,
  Clock,
  Calendar,
  CheckCircle2,
  CheckCheck,
} from 'lucide-react';
import Layout from '../components/Layout';
import Button from '../components/Button';
import api from '../services/api';
import {
  getReadNotifications,
  getStoredUser,
  setReadNotifications,
  setStoredUser,
} from '../utils/storage';
import {
  formatDueDate,
  isDueToday,
  isDueWithinDays,
  isOverdue,
  isTaskCompleted,
} from '../utils/tasks';

const Notifications = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(getStoredUser);
  const [tasks, setTasks] = useState([]);
  const [readIds, setReadIds] = useState(getReadNotifications);
  const [filter, setFilter] = useState('All');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const [tasksRes, profileRes] = await Promise.allSettled([
        api.get('/tasks/all'),
        api.get('/profile'),
      ]);

      if (tasksRes.status === 'fulfilled' && Array.isArray(tasksRes.value.data)) {
        setTasks(tasksRes.value.data);
      }
      if (profileRes.status === 'fulfilled' && profileRes.value.data) {
        setUser(profileRes.value.data);
        setStoredUser(profileRes.value.data);
      }
      if (tasksRes.status === 'rejected') {
        throw tasksRes.reason;
      }
    } catch {
      setError('Unable to load notifications. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadNotifications();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadNotifications]);

  const notifications = useMemo(() => {
    const items = [];

    tasks.forEach((task) => {
      if (isOverdue(task)) {
        items.push({
          id: `overdue-${task.id}-${task.dueDate}`,
          type: 'overdue',
          title: `Overdue: ${task.title}`,
          message: `This task was due on ${formatDueDate(task.dueDate)}.`,
          dateLabel: formatDueDate(task.dueDate),
          icon: AlertCircle,
          iconClass: 'bg-red-50 text-red-600',
          target: '/tasks',
        });
      } else if (!isTaskCompleted(task) && isDueToday(task.dueDate)) {
        items.push({
          id: `today-${task.id}-${task.dueDate}`,
          type: 'today',
          title: `Due Today: ${task.title}`,
          message: 'Scheduled for completion today.',
          dateLabel: 'Today',
          icon: Clock,
          iconClass: 'bg-amber-50 text-amber-600',
          target: '/tasks',
        });
      } else if (isDueWithinDays(task, 3)) {
        items.push({
          id: `upcoming-${task.id}-${task.dueDate}`,
          type: 'upcoming',
          title: `Upcoming: ${task.title}`,
          message: `Coming up on ${formatDueDate(task.dueDate)}.`,
          dateLabel: formatDueDate(task.dueDate),
          icon: Calendar,
          iconClass: 'bg-blue-50 text-blue-600',
          target: '/calendar',
        });
      } else if (isTaskCompleted(task)) {
        items.push({
          id: `done-${task.id}`,
          type: 'completed',
          title: `Completed: ${task.title}`,
          message: 'Great job finishing this task.',
          dateLabel: formatDueDate(task.dueDate),
          icon: CheckCircle2,
          iconClass: 'bg-[#1d5335]/10 text-[#1d5335]',
          target: '/tasks',
        });
      }
    });

    return items;
  }, [tasks]);

  const unreadCount = notifications.filter((item) => !readIds.includes(item.id)).length;

  const filteredNotifications = notifications.filter((item) => {
    if (filter === 'Unread') return !readIds.includes(item.id);
    if (filter === 'Overdue') return item.type === 'overdue';
    if (filter === 'Upcoming') return item.type === 'today' || item.type === 'upcoming';
    return true;
  });

  const markAsRead = (id) => {
    if (readIds.includes(id)) return;
    const next = [...readIds, id];
    setReadIds(next);
    setReadNotifications(next);
  };

  const markAllAsRead = () => {
    const next = Array.from(new Set([...readIds, ...notifications.map((item) => item.id)]));
    setReadIds(next);
    setReadNotifications(next);
  };

  return (
    <Layout user={user} hasNotifications={unreadCount > 0}>
      <div className="space-y-4 p-3 pb-20 sm:space-y-6 sm:p-6 lg:pb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold text-neutral-900 sm:text-2xl">
              <Bell className="h-6 w-6 text-[#1d5335]" />
              Notifications
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              {unreadCount > 0
                ? `${unreadCount} unread ${unreadCount === 1 ? 'alert' : 'alerts'} from your tasks`
                : 'You are all caught up!'}
            </p>
          </div>
          {unreadCount > 0 && (
            <Button variant="outline" icon={CheckCheck} onClick={markAllAsRead} className="h-10 text-xs">
              Mark all as read
            </Button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {['All', 'Unread', 'Overdue', 'Upcoming'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                filter === tab
                  ? 'bg-[#1d5335] text-white'
                  : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {error && (
          <div role="alert" className="rounded-[16px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="space-y-3">
          {isLoading && (
            <div className="rounded-[16px] border border-dashed border-neutral-200 bg-white p-8 text-center text-sm text-neutral-500">
              Loading notifications...
            </div>
          )}

          {!isLoading &&
            !error &&
            filteredNotifications.map((item) => {
              const Icon = item.icon;
              const isRead = readIds.includes(item.id);
              return (
                <article
                  key={item.id}
                  onClick={() => {
                    markAsRead(item.id);
                    navigate(item.target);
                  }}
                  className={`flex cursor-pointer items-start gap-3 rounded-[16px] border bg-white p-4 transition-all hover:shadow-sm ${
                    isRead ? 'border-neutral-200/70 opacity-75' : 'border-[#1d5335]/30 shadow-[0_2px_6px_-2px_rgba(29,83,53,0.12)]'
                  }`}
                >
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.iconClass}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-semibold text-neutral-900">{item.title}</h2>
                      {!isRead && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#1d5335]" aria-label="Unread" />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-500">{item.message}</p>
                    <p className="mt-1 text-[11px] font-medium text-neutral-400">{item.dateLabel}</p>
                  </div>
                </article>
              );
            })}

          {!isLoading && !error && filteredNotifications.length === 0 && (
            <div className="rounded-[16px] border border-dashed border-neutral-200 bg-white p-10 text-center">
              <Bell className="mx-auto h-8 w-8 text-neutral-300" />
              <p className="mt-2 text-sm font-medium text-neutral-700">No notifications</p>
              <p className="mt-1 text-xs text-neutral-500">
                Deadlines and overdue reminders will appear here automatically.
              </p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Notifications;
