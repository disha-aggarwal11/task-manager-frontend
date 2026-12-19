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

export const isTaskCompleted = (task) =>
  Boolean(task?.completed) || task?.status === 'COMPLETED';

export const getTaskPriority = (task) => {
  const priority = task?.priority?.toUpperCase();
  if (priority === 'HIGH' || priority === 'MEDIUM' || priority === 'LOW') {
    return priority;
  }
  return 'MEDIUM';
};

export const getTaskStatus = (task) =>
  isTaskCompleted(task) ? 'COMPLETED' : 'PENDING';

export const isDueToday = (dueDate) => Boolean(dueDate) && dueDate === getDateKey(new Date());

export const isOverdue = (task) =>
  !isTaskCompleted(task) && Boolean(task?.dueDate) && task.dueDate < getDateKey(new Date());

export const isDueWithinDays = (task, days = 3) => {
  if (isTaskCompleted(task) || !task?.dueDate) return false;
  const todayKey = getDateKey(new Date());
  const limitDate = new Date();
  limitDate.setDate(limitDate.getDate() + days);
  const limitKey = getDateKey(limitDate);
  return task.dueDate > todayKey && task.dueDate <= limitKey;
};

export const getPriorityBadgeClass = (priority) => {
  switch ((priority || 'MEDIUM').toUpperCase()) {
    case 'HIGH':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'LOW':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    default:
      return 'bg-amber-50 text-amber-700 border-amber-200';
  }
};

export const getApiErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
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
