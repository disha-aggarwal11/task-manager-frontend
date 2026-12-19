import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Calendar,
  Pencil,
  Trash2,
  Plus,
  Filter,
  SortAsc,
  Flag,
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
  getPriorityBadgeClass,
  getTaskPriority,
  isDueToday,
  isOverdue,
  isTaskCompleted,
} from '../utils/tasks';

const TASK_STATUSES = ['All', 'Pending', 'Completed', 'Overdue'];
const TASK_PRIORITIES = ['All', 'High', 'Medium', 'Low'];
const SORT_OPTIONS = [
  { label: 'Newest First', value: 'newest' },
  { label: 'Oldest First', value: 'oldest' },
  { label: 'Due Date', value: 'dueDate' },
  { label: 'Priority', value: 'priority' },
];

const PRIORITY_ORDER = { HIGH: 0, MEDIUM: 1, LOW: 2 };

const EMPTY_TASK_FORM = {
  title: '',
  description: '',
  dueDate: '',
  priority: 'MEDIUM',
  status: 'PENDING',
};

const MyTasks = () => {
  const [searchParams] = useSearchParams();
  const [user, setUser] = useState(getStoredUser);
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState(EMPTY_TASK_FORM);
  const [taskFormError, setTaskFormError] = useState('');
  const [taskActionError, setTaskActionError] = useState('');
  const [taskActionSuccess, setTaskActionSuccess] = useState('');
  const [isTaskSaving, setIsTaskSaving] = useState(false);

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
    } catch (loadError) {
      setError(
        loadError.response?.status === 401 || loadError.response?.status === 403
          ? 'Your session has expired. Please sign in again.'
          : 'Unable to load your tasks. Please try again.'
      );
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

  const filteredTasks = useMemo(() => {
    let result = [...tasks];

    if (statusFilter === 'Pending') {
      result = result.filter((task) => !isTaskCompleted(task));
    } else if (statusFilter === 'Completed') {
      result = result.filter(isTaskCompleted);
    } else if (statusFilter === 'Overdue') {
      result = result.filter(isOverdue);
    }

    if (priorityFilter !== 'All') {
      result = result.filter(
        (task) => getTaskPriority(task) === priorityFilter.toUpperCase()
      );
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (task) =>
          task.title.toLowerCase().includes(query) ||
          task.description?.toLowerCase().includes(query)
      );
    }

    switch (sortBy) {
      case 'newest':
        result.sort((a, b) => b.id - a.id);
        break;
      case 'oldest':
        result.sort((a, b) => a.id - b.id);
        break;
      case 'dueDate':
        result.sort((a, b) => {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate) - new Date(b.dueDate);
        });
        break;
      case 'priority':
        result.sort(
          (a, b) =>
            PRIORITY_ORDER[getTaskPriority(a)] - PRIORITY_ORDER[getTaskPriority(b)]
        );
        break;
      default:
        break;
    }

    return result;
  }, [tasks, statusFilter, priorityFilter, searchQuery, sortBy]);

  const openTaskModal = (task = null) => {
    setEditingTask(task);
    setTaskForm(
      task
        ? {
            title: task.title,
            description: task.description,
            dueDate: task.dueDate || '',
            priority: getTaskPriority(task),
            status: isTaskCompleted(task) ? 'COMPLETED' : 'PENDING',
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
    const { name, value } = event.target;
    setTaskForm((current) => ({ ...current, [name]: value }));
  };

  const handleTaskSubmit = async (event) => {
    event.preventDefault();

    if (!taskForm.title.trim() || !taskForm.description.trim()) {
      setTaskFormError('Title and description are required.');
      return;
    }

    const completed = taskForm.status === 'COMPLETED';
    const taskPayload = {
      title: taskForm.title.trim(),
      description: taskForm.description.trim(),
      dueDate: taskForm.dueDate || null,
      priority: taskForm.priority,
      status: taskForm.status,
      completed,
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
      await loadTasks();
    } catch (saveError) {
      setTaskFormError(getApiErrorMessage(saveError, 'Unable to save the task.'));
    } finally {
      setIsTaskSaving(false);
    }
  };

  const toggleTaskCompletion = async (task) => {
    const nextCompleted = !isTaskCompleted(task);
    setIsTaskSaving(true);
    setTaskActionError('');

    try {
      await api.patch(`/tasks/${task.id}`, {
        title: task.title,
        description: task.description,
        dueDate: task.dueDate || null,
        priority: getTaskPriority(task),
        status: nextCompleted ? 'COMPLETED' : 'PENDING',
        completed: nextCompleted,
      });
      setTaskActionSuccess(
        nextCompleted ? 'Task completed successfully.' : 'Task marked as pending.'
      );
      await loadTasks();
    } catch (toggleError) {
      setTaskActionError(getApiErrorMessage(toggleError, 'Unable to update the task.'));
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
      await loadTasks();
    } catch (deleteError) {
      setTaskActionError(getApiErrorMessage(deleteError, 'Unable to delete the task.'));
    } finally {
      setIsTaskSaving(false);
    }
  };

  const hasNotifications = tasks.some(
    (task) => isOverdue(task) || (!isTaskCompleted(task) && isDueToday(task.dueDate))
  );

  return (
    <Layout
      user={user}
      onTaskCreate={() => openTaskModal()}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      hasNotifications={hasNotifications}
    >
      <div className="space-y-4 p-3 pb-20 sm:space-y-6 sm:p-6 lg:pb-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">My Tasks</h1>
            <p className="mt-1 text-sm text-neutral-500">
              {filteredTasks.length} {filteredTasks.length === 1 ? 'task' : 'tasks'} found
            </p>
          </div>
          <Button
            variant="primary"
            icon={Plus}
            onClick={() => openTaskModal()}
            className="h-10 px-5 text-xs"
          >
            New Task
          </Button>
        </div>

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

        {/* Filters */}
        <div className="flex flex-col gap-3 rounded-[20px] border border-neutral-200/80 bg-white p-4 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <Filter className="h-4 w-4 text-neutral-500" />
            <span className="text-sm font-medium text-neutral-700">Status:</span>
            <div className="flex flex-wrap gap-2">
              {TASK_STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    statusFilter === status
                      ? 'bg-[#1d5335] text-white'
                      : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Flag className="h-4 w-4 text-neutral-500" />
            <span className="text-sm font-medium text-neutral-700">Priority:</span>
            <div className="flex flex-wrap gap-2">
              {TASK_PRIORITIES.map((priority) => (
                <button
                  key={priority}
                  type="button"
                  onClick={() => setPriorityFilter(priority)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    priorityFilter === priority
                      ? 'bg-[#1d5335] text-white'
                      : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
                  }`}
                >
                  {priority}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SortAsc className="h-4 w-4 text-neutral-500" />
            <span className="text-sm font-medium text-neutral-700">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-600 transition-colors hover:border-neutral-300 focus:border-[#1d5335] focus:outline-none focus:ring-2 focus:ring-[#1d5335]/10"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Tasks List */}
        <div className="space-y-3">
          {isLoading && (
            <div className="rounded-[16px] border border-dashed border-neutral-200 bg-white p-8 text-center">
              <p className="text-sm text-neutral-500">Loading tasks...</p>
            </div>
          )}

          {!isLoading && error && (
            <div className="rounded-[16px] border border-dashed border-neutral-200 bg-white p-8 text-center">
              <p className="text-sm text-neutral-500">{error}</p>
              <Button variant="ghost" onClick={loadTasks} className="mt-3 text-xs">
                Try Again
              </Button>
            </div>
          )}

          {!isLoading &&
            !error &&
            filteredTasks.map((task) => {
              const completed = isTaskCompleted(task);
              const priority = getTaskPriority(task);
              const overdue = isOverdue(task);

              return (
                <article
                  key={task.id}
                  className="rounded-[16px] border border-neutral-200/80 bg-white p-3 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-[0_4px_12px_-4px_rgba(0,0,0,0.08)] sm:p-4"
                >
                  <div className="flex items-start gap-2 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => toggleTaskCompletion(task)}
                      disabled={isTaskSaving}
                      aria-label={
                        completed
                          ? `Mark ${task.title} as pending`
                          : `Mark ${task.title} as completed`
                      }
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        completed
                          ? 'border-[#1d5335] bg-[#1d5335] text-white'
                          : 'border-neutral-300 bg-white'
                      }`}
                    >
                      {completed && <CheckCircle2 className="h-3.5 w-3.5" />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2 sm:gap-3">
                        <h3
                          className={`text-sm font-semibold leading-snug ${
                            completed ? 'text-neutral-400 line-through' : 'text-neutral-900'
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

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase ${getPriorityBadgeClass(
                            priority
                          )}`}
                        >
                          {priority}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-neutral-400">
                          <Calendar className="h-3 w-3" />
                          <span className="whitespace-nowrap">{formatDueDate(task.dueDate)}</span>
                        </span>
                        {overdue && (
                          <span className="rounded-md bg-red-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-red-700">
                            Overdue
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}

          {!isLoading && !error && filteredTasks.length === 0 && (
            <div className="rounded-[16px] border border-dashed border-neutral-200 bg-white p-8 text-center">
              <p className="text-sm text-neutral-500">No tasks found.</p>
              <Button
                variant="primary"
                icon={Plus}
                onClick={() => openTaskModal()}
                className="mt-4 h-10 text-xs"
              >
                Create Your First Task
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Task Modal */}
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
                <div className="w-full text-left">
                  <label
                    htmlFor="task-status"
                    className="mb-2 block text-sm font-medium text-neutral-700"
                  >
                    Status
                  </label>
                  <select
                    id="task-status"
                    name="status"
                    value={taskForm.status}
                    onChange={handleTaskFormChange}
                    disabled={isTaskSaving}
                    className="h-12 w-full rounded-[10px] border border-neutral-200 bg-white px-3.5 text-sm text-neutral-900 transition-[border-color,box-shadow] duration-200 hover:border-neutral-300 focus:border-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>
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

export default MyTasks;
