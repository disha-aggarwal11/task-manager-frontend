import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FolderKanban,
  Plus,
  CheckCircle2,
  Calendar,
  AlertCircle,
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
  getTaskPriority,
  isDueToday,
  isOverdue,
  isTaskCompleted,
} from '../utils/tasks';

const LANES = [
  {
    id: 'HIGH',
    title: 'High Priority',
    subtitle: 'Needs immediate focus',
    accent: 'border-t-red-500',
    badge: 'bg-red-50 text-red-700',
    filter: (task) => !isTaskCompleted(task) && getTaskPriority(task) === 'HIGH',
  },
  {
    id: 'MEDIUM',
    title: 'Medium Priority',
    subtitle: 'Planned active work',
    accent: 'border-t-amber-500',
    badge: 'bg-amber-50 text-amber-700',
    filter: (task) => !isTaskCompleted(task) && getTaskPriority(task) === 'MEDIUM',
  },
  {
    id: 'LOW',
    title: 'Low Priority',
    subtitle: 'Nice to finish next',
    accent: 'border-t-blue-500',
    badge: 'bg-blue-50 text-blue-700',
    filter: (task) => !isTaskCompleted(task) && getTaskPriority(task) === 'LOW',
  },
  {
    id: 'COMPLETED',
    title: 'Completed',
    subtitle: 'Finished tasks',
    accent: 'border-t-[#1d5335]',
    badge: 'bg-[#1d5335]/10 text-[#1d5335]',
    filter: (task) => isTaskCompleted(task),
  },
];

const Projects = () => {
  const [user, setUser] = useState(getStoredUser);
  const [tasks, setTasks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    priority: 'MEDIUM',
  });

  const loadBoard = useCallback(async () => {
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
      setError('Unable to load project board. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadBoard();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadBoard]);

  const filteredTasks = useMemo(() => {
    if (!searchQuery.trim()) return tasks;
    const query = searchQuery.toLowerCase();
    return tasks.filter(
      (task) =>
        task.title.toLowerCase().includes(query) ||
        task.description?.toLowerCase().includes(query)
    );
  }, [tasks, searchQuery]);

  const openModalWithPriority = (priority = 'MEDIUM') => {
    setTaskForm({
      title: '',
      description: '',
      dueDate: '',
      priority: priority === 'COMPLETED' ? 'MEDIUM' : priority,
    });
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
        dueDate: taskForm.dueDate || null,
        priority: taskForm.priority,
        completed: false,
        status: 'PENDING',
      });
      setIsModalOpen(false);
      await loadBoard();
    } catch (saveError) {
      setFormError(getApiErrorMessage(saveError, 'Unable to create task.'));
    } finally {
      setIsSaving(false);
    }
  };

  const moveTask = async (task, targetLaneId) => {
    const completed = targetLaneId === 'COMPLETED';
    const priority = completed ? getTaskPriority(task) : targetLaneId;

    setIsSaving(true);
    setError('');
    try {
      await api.patch(`/tasks/${task.id}`, {
        title: task.title,
        description: task.description,
        dueDate: task.dueDate || null,
        priority,
        completed,
        status: completed ? 'COMPLETED' : 'PENDING',
      });
      await loadBoard();
    } catch (moveError) {
      setError(getApiErrorMessage(moveError, 'Unable to update task.'));
    } finally {
      setIsSaving(false);
    }
  };

  const hasNotifications = tasks.some(
    (task) => isOverdue(task) || (!isTaskCompleted(task) && isDueToday(task.dueDate))
  );

  return (
    <Layout
      user={user}
      onTaskCreate={() => openModalWithPriority('MEDIUM')}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      hasNotifications={hasNotifications}
    >
      <div className="space-y-4 p-3 pb-20 sm:space-y-6 sm:p-6 lg:pb-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold text-neutral-900 sm:text-2xl">
              <FolderKanban className="h-6 w-6 text-[#1d5335]" />
              Projects Board
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              Organize and move tasks across priority workspaces
            </p>
          </div>
          <Button
            variant="primary"
            icon={Plus}
            onClick={() => openModalWithPriority('MEDIUM')}
            className="h-10 px-5 text-xs"
          >
            New Task
          </Button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-[16px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="rounded-[16px] border border-dashed border-neutral-200 bg-white p-10 text-center text-sm text-neutral-500">
            Loading board...
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {LANES.map((lane) => {
              const laneTasks = filteredTasks.filter(lane.filter);

              return (
                <section
                  key={lane.id}
                  className={`flex flex-col rounded-[20px] border border-t-4 border-neutral-200/80 bg-white p-4 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] ${lane.accent}`}
                >
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-neutral-900">{lane.title}</h2>
                      <p className="text-[11px] text-neutral-500">{lane.subtitle}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${lane.badge}`}>
                      {laneTasks.length}
                    </span>
                  </div>

                  <div className="flex-1 space-y-2.5">
                    {laneTasks.map((task) => {
                      const overdue = isOverdue(task);
                      const completed = isTaskCompleted(task);

                      return (
                        <article
                          key={task.id}
                          className="rounded-[14px] border border-neutral-200/80 bg-neutral-50/50 p-3 transition-colors hover:bg-neutral-50"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h3
                              className={`text-sm font-medium leading-snug ${
                                completed ? 'text-neutral-400 line-through' : 'text-neutral-900'
                              }`}
                            >
                              {task.title}
                            </h3>
                            <button
                              type="button"
                              onClick={() => moveTask(task, completed ? 'MEDIUM' : 'COMPLETED')}
                              disabled={isSaving}
                              aria-label={completed ? 'Reopen task' : 'Complete task'}
                              className={`shrink-0 rounded-md p-0.5 transition-colors ${
                                completed
                                  ? 'text-[#1d5335] hover:text-neutral-500'
                                  : 'text-neutral-300 hover:text-[#1d5335]'
                              }`}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                          </div>

                          {task.description && (
                            <p className="mt-1 line-clamp-2 text-xs text-neutral-500">
                              {task.description}
                            </p>
                          )}

                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                            <span
                              className={`flex items-center gap-1 text-[11px] ${
                                overdue ? 'font-medium text-red-600' : 'text-neutral-400'
                              }`}
                            >
                              {overdue ? (
                                <AlertCircle className="h-3 w-3" />
                              ) : (
                                <Calendar className="h-3 w-3" />
                              )}
                              {formatDueDate(task.dueDate)}
                            </span>

                            <select
                              aria-label={`Move ${task.title}`}
                              value={lane.id}
                              disabled={isSaving}
                              onChange={(e) => moveTask(task, e.target.value)}
                              className="rounded-md border border-neutral-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-neutral-600 focus:border-[#1d5335] focus:outline-none"
                            >
                              <option value="HIGH">High</option>
                              <option value="MEDIUM">Medium</option>
                              <option value="LOW">Low</option>
                              <option value="COMPLETED">Done</option>
                            </select>
                          </div>
                        </article>
                      );
                    })}

                    {laneTasks.length === 0 && (
                      <div className="rounded-[12px] border border-dashed border-neutral-200 py-6 text-center text-xs text-neutral-400">
                        No tasks here
                      </div>
                    )}
                  </div>

                  {lane.id !== 'COMPLETED' && (
                    <button
                      type="button"
                      onClick={() => openModalWithPriority(lane.id)}
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-neutral-200 py-2 text-xs font-medium text-neutral-500 transition-colors hover:border-[#1d5335] hover:text-[#1d5335]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add to {lane.title}
                    </button>
                  )}
                </section>
              );
            })}
          </div>
        )}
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
            aria-labelledby="project-task-title"
            className="relative z-10 w-full max-w-md rounded-t-[24px] border border-neutral-200/80 bg-white p-5 shadow-xl sm:rounded-[20px] sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 id="project-task-title" className="text-lg font-semibold text-neutral-900">
                Add Task
              </h2>
              <button
                type="button"
                onClick={() => !isSaving && setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100"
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
                <label htmlFor="board-task-desc" className="mb-2 block text-sm font-medium text-neutral-700">
                  Description<span className="ml-0.5 text-[#d94343]">*</span>
                </label>
                <textarea
                  id="board-task-desc"
                  rows={3}
                  value={taskForm.description}
                  onChange={(e) => setTaskForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Task details"
                  disabled={isSaving}
                  required
                  className="w-full resize-none rounded-[10px] border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 focus:border-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Due Date"
                  name="dueDate"
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm((prev) => ({ ...prev, dueDate: e.target.value }))}
                  disabled={isSaving}
                />
                <div>
                  <label htmlFor="board-task-priority" className="mb-2 block text-sm font-medium text-neutral-700">
                    Priority
                  </label>
                  <select
                    id="board-task-priority"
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

export default Projects;
