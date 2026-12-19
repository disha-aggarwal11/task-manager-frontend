import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Plus, X } from 'lucide-react';
import Layout from '../components/Layout';
import Button from '../components/Button';
import Input from '../components/Input';
import api from '../services/api';
import { getStoredUser, setStoredUser } from '../utils/storage';
import {
  getApiErrorMessage,
  getDateKey,
  getTaskPriority,
  isDueToday,
  isOverdue,
  isTaskCompleted,
} from '../utils/tasks';

const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const isSameDay = (date1, date2) =>
  date1.getFullYear() === date2.getFullYear() &&
  date1.getMonth() === date2.getMonth() &&
  date1.getDate() === date2.getDate();

const Calendar = () => {
  const [user, setUser] = useState(getStoredUser);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM',
  });

  const loadTasks = useCallback(async () => {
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
        const profileData = profileRes.value.data;
        setUser(profileData);
        setStoredUser(profileData);
      }

      if (tasksRes.status === 'rejected') {
        throw tasksRes.reason;
      }
    } catch {
      setError('Unable to load tasks. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadTasks();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadTasks]);

  const tasksByDate = useMemo(() => {
    return tasks.reduce((acc, task) => {
      if (task.dueDate) {
        if (!acc[task.dueDate]) acc[task.dueDate] = [];
        acc[task.dueDate].push(task);
      }
      return acc;
    }, {});
  }, [tasks]);

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    for (let i = 0; i < startingDayOfWeek; i++) {
      const prevDate = new Date(year, month, -startingDayOfWeek + i + 1);
      days.push({
        date: prevDate,
        isCurrentMonth: false,
        dateKey: getDateKey(prevDate),
      });
    }

    for (let i = 1; i <= daysInMonth; i++) {
      const currentDateInLoop = new Date(year, month, i);
      days.push({
        date: currentDateInLoop,
        isCurrentMonth: true,
        dateKey: getDateKey(currentDateInLoop),
      });
    }

    const remainingDays = 42 - days.length;
    for (let i = 1; i <= remainingDays; i++) {
      const nextDate = new Date(year, month + 1, i);
      days.push({
        date: nextDate,
        isCurrentMonth: false,
        dateKey: getDateKey(nextDate),
      });
    }

    return days;
  };

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const goToToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  };

  const openModal = () => {
    setTaskForm({ title: '', description: '', priority: 'MEDIUM' });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleCreateTask = async (event) => {
    event.preventDefault();
    if (!taskForm.title.trim() || !taskForm.description.trim()) {
      setFormError('Title and description are required.');
      return;
    }

    setIsSaving(true);
    setFormError('');
    try {
      await api.post('/tasks', {
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        dueDate: getDateKey(selectedDate),
        priority: taskForm.priority,
        completed: false,
        status: 'PENDING',
      });
      setIsModalOpen(false);
      await loadTasks();
    } catch (saveError) {
      setFormError(getApiErrorMessage(saveError, 'Unable to create task.'));
    } finally {
      setIsSaving(false);
    }
  };

  const days = getDaysInMonth(currentDate);
  const today = new Date();
  const selectedDateKey = getDateKey(selectedDate);
  const selectedTasks = tasksByDate[selectedDateKey] || [];
  const hasNotifications = tasks.some(
    (task) => isOverdue(task) || (!isTaskCompleted(task) && isDueToday(task.dueDate))
  );

  return (
    <Layout user={user} onTaskCreate={openModal} hasNotifications={hasNotifications}>
      <div className="space-y-4 p-3 pb-20 sm:space-y-6 sm:p-6 lg:pb-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">Calendar</h1>
            <p className="mt-1 text-sm text-neutral-500">View and schedule tasks by date</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" icon={CalendarIcon} onClick={goToToday} className="h-10 text-xs">
              Today
            </Button>
            <Button variant="primary" icon={Plus} onClick={openModal} className="h-10 text-xs">
              Add Task
            </Button>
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

        <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
          {/* Calendar */}
          <section className="rounded-[20px] border border-neutral-200/80 bg-white p-4 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-5 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-neutral-900 sm:text-lg">
                {MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={previousMonth}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-600 transition-colors hover:bg-neutral-100"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={nextMonth}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-600 transition-colors hover:bg-neutral-100"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mb-2 grid grid-cols-7 gap-1">
              {DAYS_OF_WEEK.map((day) => (
                <div
                  key={day}
                  className="flex h-8 items-center justify-center text-xs font-medium text-neutral-500"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {days.map((day, index) => {
                const isDayToday = isSameDay(day.date, today);
                const isSelected = isSameDay(day.date, selectedDate);
                const tasksOnDay = tasksByDate[day.dateKey] || [];
                const hasTask = tasksOnDay.length > 0;

                return (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setSelectedDate(day.date)}
                    className={`relative flex h-12 flex-col items-center justify-center rounded-lg text-sm transition-colors sm:h-14 ${
                      !day.isCurrentMonth
                        ? 'text-neutral-300'
                        : isSelected
                          ? 'bg-[#1d5335] text-white'
                          : isDayToday
                            ? 'bg-[#1d5335]/10 font-semibold text-[#1d5335]'
                            : 'text-neutral-900 hover:bg-neutral-50'
                    }`}
                  >
                    <span>{day.date.getDate()}</span>
                    {hasTask && day.isCurrentMonth && (
                      <div
                        className={`mt-0.5 flex gap-0.5 ${
                          isSelected ? 'opacity-100' : 'opacity-60'
                        }`}
                      >
                        {tasksOnDay.slice(0, 3).map((_, i) => (
                          <div
                            key={i}
                            className={`h-1 w-1 rounded-full ${
                              isSelected ? 'bg-white' : 'bg-[#1d5335]'
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Tasks for Selected Date */}
          <section className="rounded-[20px] border border-neutral-200/80 bg-white p-4 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-neutral-900">
                {isSameDay(selectedDate, today)
                  ? 'Today'
                  : selectedDate.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
              </h2>
              <button
                type="button"
                onClick={openModal}
                className="rounded-lg p-1.5 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-[#1d5335]"
                aria-label="Add task on selected date"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {isLoading && <p className="text-sm text-neutral-500">Loading tasks...</p>}

            {!isLoading && selectedTasks.length === 0 && (
              <div className="rounded-[12px] border border-dashed border-neutral-200 bg-neutral-50 p-6 text-center">
                <CalendarIcon className="mx-auto h-8 w-8 text-neutral-300" />
                <p className="mt-2 text-sm text-neutral-500">No tasks scheduled</p>
                <Button variant="ghost" icon={Plus} onClick={openModal} className="mt-3 h-9 text-xs">
                  Schedule a Task
                </Button>
              </div>
            )}

            {!isLoading && selectedTasks.length > 0 && (
              <div className="space-y-3">
                {selectedTasks.map((task) => {
                  const completed = isTaskCompleted(task);
                  const priority = getTaskPriority(task);
                  return (
                    <div
                      key={task.id}
                      className="rounded-[12px] border border-neutral-200 bg-white p-3 transition-shadow hover:shadow-sm"
                    >
                      <div className="flex items-start gap-2">
                        <div
                          className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                            completed ? 'bg-[#1d5335]' : 'bg-amber-500'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <h3
                            className={`text-sm font-medium ${
                              completed
                                ? 'text-neutral-400 line-through'
                                : 'text-neutral-900'
                            }`}
                          >
                            {task.title}
                          </h3>
                          {task.description && (
                            <p className="mt-0.5 text-xs text-neutral-500">{task.description}</p>
                          )}
                          <div className="mt-1 flex items-center gap-2">
                            <span
                              className={`text-[10px] font-semibold uppercase ${
                                priority === 'HIGH'
                                  ? 'text-red-600'
                                  : priority === 'MEDIUM'
                                    ? 'text-amber-600'
                                    : 'text-blue-600'
                              }`}
                            >
                              {priority}
                            </span>
                            <span className="text-[10px] text-neutral-400">
                              {completed ? 'Completed' : 'Pending'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/30 p-0 sm:items-center sm:p-4">
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            onClick={() => !isSaving && setIsModalOpen(false)}
            aria-label="Close modal"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendar-task-title"
            className="relative z-10 w-full max-w-md rounded-t-[24px] border border-neutral-200/80 bg-white p-5 shadow-xl sm:rounded-[20px] sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 id="calendar-task-title" className="text-lg font-semibold text-neutral-900">
                  Schedule Task
                </h2>
                <p className="text-xs text-neutral-500">Due on {selectedDateKey}</p>
              </div>
              <button
                type="button"
                onClick={() => !isSaving && setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div role="alert" className="mb-4 rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateTask} className="space-y-4">
              <Input
                label="Title"
                name="title"
                value={taskForm.title}
                onChange={(e) => setTaskForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Task title"
                disabled={isSaving}
                required
              />
              <div>
                <label htmlFor="calendar-task-desc" className="mb-2 block text-sm font-medium text-neutral-700">
                  Description<span className="ml-0.5 text-[#d94343]">*</span>
                </label>
                <textarea
                  id="calendar-task-desc"
                  rows={3}
                  value={taskForm.description}
                  onChange={(e) => setTaskForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Task details"
                  disabled={isSaving}
                  required
                  className="w-full resize-none rounded-[10px] border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10"
                />
              </div>
              <div>
                <label htmlFor="calendar-task-priority" className="mb-2 block text-sm font-medium text-neutral-700">
                  Priority
                </label>
                <select
                  id="calendar-task-priority"
                  value={taskForm.priority}
                  onChange={(e) => setTaskForm((prev) => ({ ...prev, priority: e.target.value }))}
                  disabled={isSaving}
                  className="h-12 w-full rounded-[10px] border border-neutral-200 bg-white px-3.5 text-sm text-neutral-900 focus:border-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10"
                >
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button variant="ghost" onClick={() => setIsModalOpen(false)} disabled={isSaving} className="h-10">
                  Cancel
                </Button>
                <Button type="submit" isLoading={isSaving} loadingText="Saving..." className="h-10">
                  Create Task
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </Layout>
  );
};

export default Calendar;
