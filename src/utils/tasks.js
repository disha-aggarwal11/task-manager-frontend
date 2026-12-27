export const getDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const formatDueDate = (dueDate) => {
  if (!dueDate) return 'No due date';
  return new Date(`${dueDate}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const PRIORITY_OPTIONS = [
  { value: 'VERY_HIGH', label: 'Very High' },
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LOW', label: 'Low' },
];

export const isTaskCompleted = (task) =>
  Boolean(task?.completed) || task?.status === 'COMPLETED';

export const getTaskPriority = (task) => {
  const raw = (task?.priority || 'MEDIUM').toUpperCase().replace(/\s+/g, '_').replace(/-/g, '_');
  if (raw === 'VERY_HIGH' || raw === 'HIGH' || raw === 'MEDIUM' || raw === 'LOW') {
    return raw;
  }
  return 'MEDIUM';
};

export const getPriorityLabel = (priority) => {
  switch (getTaskPriority({ priority })) {
    case 'VERY_HIGH':
      return 'Very High';
    case 'HIGH':
      return 'High';
    case 'LOW':
      return 'Low';
    default:
      return 'Medium';
  }
};

export const getTaskStatus = (task) =>
  isTaskCompleted(task) ? 'COMPLETED' : 'PENDING';

export const isDueToday = (dueDate) => Boolean(dueDate) && dueDate === getDateKey(new Date());

export const isOverdue = (task) =>
  !isTaskCompleted(task) && Boolean(task?.dueDate) && task.dueDate < getDateKey(new Date());

export const getOverdueDays = (task) => {
  if (typeof task?.overduePeriod === 'number' && task.overduePeriod > 0) {
    return task.overduePeriod;
  }
  if (isTaskCompleted(task) || !task?.dueDate) return 0;
  const due = new Date(`${task.dueDate}T00:00:00`);
  const today = new Date(`${getDateKey(new Date())}T00:00:00`);
  const diff = Math.round((today - due) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
};

export const getExtraDaysTaken = (task) => {
  if (typeof task?.extraDaysTaken === 'number' && task.extraDaysTaken > 0) {
    return task.extraDaysTaken;
  }
  if (!isTaskCompleted(task) || !task?.dueDate || !task?.completedAt) return 0;
  const due = new Date(`${task.dueDate}T00:00:00`);
  const done = new Date(`${task.completedAt}T00:00:00`);
  const diff = Math.round((done - due) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
};

export const isDueWithinDays = (task, days = 3) => {
  if (isTaskCompleted(task) || !task?.dueDate) return false;
  const todayKey = getDateKey(new Date());
  const limitDate = new Date();
  limitDate.setDate(limitDate.getDate() + days);
  const limitKey = getDateKey(limitDate);
  return task.dueDate > todayKey && task.dueDate <= limitKey;
};

export const getPriorityBadgeClass = (priority) => {
  switch (getTaskPriority({ priority })) {
    case 'VERY_HIGH':
      return 'bg-red-600 text-white border-red-600';
    case 'HIGH':
      return 'bg-orange-500 text-white border-orange-500';
    case 'LOW':
      return 'bg-emerald-600 text-white border-emerald-600';
    default:
      return 'bg-yellow-300 text-neutral-900 border-yellow-400';
  }
};

export const getApiErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.status === 429) {
    const retryAfter = error.response.headers?.['retry-after'];
    if (retryAfter) {
      return `Too many requests. Please wait ${retryAfter} seconds and try again.`;
    }
    return 'Too many requests. Please wait a moment and try again.';
  }

  const responseData = error?.response?.data;

  if (typeof responseData === 'string' && responseData.trim()) return responseData;
  if (typeof responseData?.message === 'string' && responseData.message.trim()) {
    return responseData.message;
  }
  if (responseData && typeof responseData === 'object') {
    const values = Object.values(responseData).filter((value) => typeof value === 'string' && value.trim());
    if (values.length > 0) return values.join(' ');
  }

  return error?.request ? 'Unable to connect to the server.' : fallback;
};

export const computeTaskStats = (tasks = []) => {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(isTaskCompleted).length;
  const pendingTasks = totalTasks - completedTasks;
  const overdueTasks = tasks.filter(isOverdue).length;
  const dueTodayTasks = tasks.filter((task) => !isTaskCompleted(task) && isDueToday(task.dueDate)).length;
  return { totalTasks, completedTasks, pendingTasks, overdueTasks, dueTodayTasks };
};
