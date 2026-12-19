import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BellRing, CheckCircle2, AlertCircle, RefreshCw, X } from 'lucide-react';
import Layout from '../../components/Layout';
import Button from '../../components/Button';
import PriorityBadge from '../../components/PriorityBadge';
import AudioPlayer from '../../components/AudioPlayer';
import EnterpriseDataTable from '../../components/EnterpriseDataTable';
import api from '../../services/api';
import { getStoredUser, setStoredUser } from '../../utils/storage';
import {
  formatDueDate,
  getApiErrorMessage,
  getDateKey,
  getOverdueDays,
  isOverdue,
  PRIORITY_OPTIONS,
} from '../../utils/tasks';

const EmployeePendingTasks = () => {
  const [user, setUser] = useState(getStoredUser);
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Complete modal state
  const [completeModal, setCompleteModal] = useState(null); // task object or null
  const [reasonForDelay, setReasonForDelay] = useState('');
  const [isCompleting, setIsCompleting] = useState(false);
  const [completeError, setCompleteError] = useState('');

  // Reminder state
  const [remindingId, setRemindingId] = useState(null);

  const loadTasks = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [profileRes, tasksRes] = await Promise.allSettled([
        api.get('/profile'),
        api.get('/tasks/employee/pending'),
      ]);
      if (profileRes.status === 'fulfilled' && profileRes.value.data) {
        setUser(profileRes.value.data);
        setStoredUser(profileRes.value.data);
      }
      if (tasksRes.status === 'fulfilled' && Array.isArray(tasksRes.value.data)) {
        setTasks(tasksRes.value.data);
      } else if (tasksRes.status === 'rejected') {
        throw tasksRes.reason;
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load pending tasks.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => loadTasks(), 0);
    return () => window.clearTimeout(timer);
  }, [loadTasks]);

  const openCompleteModal = (task) => {
    setCompleteModal(task);
    setReasonForDelay('');
    setCompleteError('');
  };

  const closeCompleteModal = () => {
    if (isCompleting) return;
    setCompleteModal(null);
    setReasonForDelay('');
    setCompleteError('');
  };

  const handleComplete = async (e) => {
    e.preventDefault();
    if (!completeModal) return;

    const overdue = isOverdue(completeModal);
    if (overdue && !reasonForDelay.trim()) {
      setCompleteError('Reason for delay is mandatory when the task is overdue.');
      return;
    }

    setIsCompleting(true);
    setCompleteError('');
    try {
      await api.post(`/tasks/${completeModal.id}/complete`, {
        completedAt: getDateKey(new Date()),
        reasonForDelay: reasonForDelay.trim() || null,
      });
      setSuccess(`"${completeModal.title}" marked as completed.`);
      closeCompleteModal();
      await loadTasks();
    } catch (err) {
      setCompleteError(getApiErrorMessage(err, 'Unable to complete the task.'));
    } finally {
      setIsCompleting(false);
    }
  };

  const sendReminder = useCallback(async (task) => {
    setRemindingId(task.id);
    setError('');
    setSuccess('');
    try {
      await api.post(`/tasks/${task.id}/acknowledge`, {});
      setSuccess(`Reminder acknowledged for "${task.title}".`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to send acknowledgement.'));
    } finally {
      setRemindingId(null);
    }
  }, []);

  const columns = useMemo(
    () => [
      {
        key: 'dateGiven',
        label: 'Date of Task Recd',
        filterPlaceholder: 'YYYY-MM-DD',
        render: (row) => <span className="whitespace-nowrap">{formatDueDate(row.dateGiven || row.createdAt)}</span>,
      },
      {
        key: 'title',
        label: 'Task Details',
        filterValue: (row) => `${row.title || ''} ${row.description || ''}`,
        render: (row) => (
          <div className="min-w-[180px] space-y-1">
            <p className="font-semibold text-neutral-900">{row.title}</p>
            {row.description && row.description !== row.title && (
              <p className="text-[11px] text-neutral-500">{row.description}</p>
            )}
            <AudioPlayer audioUrl={row.audioUrl} />
          </div>
        ),
      },
      {
        key: 'assignedByName',
        label: 'Assigned By',
        filterValue: (row) => row.assignedByName || '',
        render: (row) => (
          <span className="whitespace-nowrap font-medium text-neutral-900">
            {row.assignedByName || 'MD / Admin'}
          </span>
        ),
      },
      {
        key: 'priority',
        label: 'Priority',
        filterType: 'select',
        filterOptions: PRIORITY_OPTIONS,
        sortValue: (row) => ({ VERY_HIGH: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }[row.priority] ?? 2),
        render: (row) => <PriorityBadge priority={row.priority} />,
      },
      {
        key: 'dueDate',
        label: 'Due Date',
        filterPlaceholder: 'YYYY-MM-DD',
        render: (row) => <span className="whitespace-nowrap">{formatDueDate(row.dueDate)}</span>,
      },
      {
        key: 'overduePeriod',
        label: 'Overdue Period',
        sortValue: (row) => getOverdueDays(row),
        filterValue: (row) => {
          const days = getOverdueDays(row);
          return days > 0 ? `${days} days overdue` : 'On time';
        },
        render: (row) => {
          const days = getOverdueDays(row);
          return days > 0 ? (
            <span className="inline-flex rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 whitespace-nowrap">
              {days} {days === 1 ? 'day' : 'days'} overdue
            </span>
          ) : (
            <span className="text-[11px] font-medium text-[#1d5335] whitespace-nowrap">On time</span>
          );
        },
      },
      {
        key: 'progressDetails',
        label: 'Progress Details',
        filterPlaceholder: 'Search progress...',
        render: (row) => (
          <p className="max-w-[180px] text-[11px] text-neutral-600">
            {row.progressDetails || <span className="italic text-neutral-400">No update yet</span>}
          </p>
        ),
      },
      {
        key: 'reminder',
        label: 'Reminder RECD',
        sortable: false,
        filterable: false,
        render: (row) => (
          <Button
            variant="outline"
            icon={BellRing}
            onClick={() => sendReminder(row)}
            isLoading={remindingId === row.id}
            loadingText="..."
            className="h-8 px-2.5 text-[11px] whitespace-nowrap border-blue-200 text-blue-700 hover:bg-blue-50"
          >
            Reminder RECD
          </Button>
        ),
      },
      {
        key: 'complete',
        label: 'Action',
        sortable: false,
        filterable: false,
        render: (row) => (
          <Button
            variant="primary"
            onClick={() => openCompleteModal(row)}
            className="h-8 px-3 text-[11px] whitespace-nowrap bg-orange-500 hover:bg-orange-600 border-orange-500"
          >
            Complete
          </Button>
        ),
      },
    ],
    [remindingId, sendReminder]
  );

  return (
    <Layout user={user}>
      <div className="space-y-4 p-3 pb-20 sm:p-6 lg:pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/employee"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
              aria-label="Back to Employee Dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">Pending Tasks</h1>
              <p className="text-xs text-neutral-500 sm:text-sm">
                Tasks assigned to you that need to be completed. Click Complete to submit.
              </p>
            </div>
          </div>
          <Button variant="outline" icon={RefreshCw} onClick={loadTasks} className="h-9 px-3 text-xs">
            Refresh
          </Button>
        </div>

        {success && (
          <div role="status" className="flex items-center gap-2 rounded-[14px] border border-[#1d5335]/20 bg-[#1d5335]/5 px-4 py-3 text-sm text-[#1d5335]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-center gap-2 rounded-[14px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <EnterpriseDataTable
          columns={columns}
          data={tasks}
          isLoading={isLoading}
          defaultSortKey="dueDate"
          defaultSortDir="asc"
          emptyMessage="No pending tasks assigned to you."
        />
      </div>

      {/* Complete Task Modal */}
      {completeModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            onClick={closeCompleteModal}
            aria-label="Close modal"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="complete-task-title"
            className="relative z-10 w-full max-w-lg rounded-[20px] border border-neutral-200/80 bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 id="complete-task-title" className="text-lg font-bold text-neutral-900">
                  Mark Task as Complete
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Submission date defaults to today.
                </p>
              </div>
              <button
                type="button"
                onClick={closeCompleteModal}
                disabled={isCompleting}
                className="rounded-xl p-2 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Task info summary */}
            <div className="mb-5 space-y-2 rounded-[14px] border border-neutral-100 bg-neutral-50 p-4 text-sm">
              <div className="flex gap-2">
                <span className="w-28 shrink-0 text-xs font-medium text-neutral-500">Date Recd</span>
                <span className="text-neutral-900">{formatDueDate(completeModal.dateGiven || completeModal.createdAt)}</span>
              </div>
              <div className="flex gap-2">
                <span className="w-28 shrink-0 text-xs font-medium text-neutral-500">Task</span>
                <span className="font-semibold text-neutral-900">{completeModal.title}</span>
              </div>
              <div className="flex gap-2">
                <span className="w-28 shrink-0 text-xs font-medium text-neutral-500">Assigned By</span>
                <span className="text-neutral-900">{completeModal.assignedByName || 'MD / Admin'}</span>
              </div>
              <div className="flex gap-2">
                <span className="w-28 shrink-0 text-xs font-medium text-neutral-500">Priority</span>
                <PriorityBadge priority={completeModal.priority} />
              </div>
              {getOverdueDays(completeModal) > 0 && (
                <div className="flex gap-2">
                  <span className="w-28 shrink-0 text-xs font-medium text-neutral-500">Delayed Period</span>
                  <span className="font-semibold text-red-600">
                    {getOverdueDays(completeModal)} {getOverdueDays(completeModal) === 1 ? 'day' : 'days'} overdue
                  </span>
                </div>
              )}
            </div>

            {completeError && (
              <div role="alert" className="mb-4 rounded-[10px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                {completeError}
              </div>
            )}

            <form onSubmit={handleComplete} className="space-y-4">
              <div>
                <label htmlFor="reason-for-delay" className="mb-2 block text-sm font-medium text-neutral-700">
                  Reason for Delay
                  {isOverdue(completeModal) && (
                    <span className="ml-1 text-[#d94343]">* (Mandatory — task is overdue)</span>
                  )}
                </label>
                <textarea
                  id="reason-for-delay"
                  rows={3}
                  value={reasonForDelay}
                  onChange={(e) => setReasonForDelay(e.target.value)}
                  placeholder={
                    isOverdue(completeModal)
                      ? 'Provide reason for delayed completion (required)...'
                      : 'Optional — provide reason if completed late...'
                  }
                  disabled={isCompleting}
                  required={isOverdue(completeModal)}
                  className="w-full resize-none rounded-[10px] border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10 disabled:opacity-50"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-neutral-100 pt-3">
                <Button variant="ghost" onClick={closeCompleteModal} disabled={isCompleting} className="h-10">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  icon={CheckCircle2}
                  isLoading={isCompleting}
                  loadingText="Submitting..."
                  className="h-10 px-5 bg-[#1d5335] hover:bg-[#174429] border-[#1d5335]"
                >
                  SEND
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </Layout>
  );
};

export default EmployeePendingTasks;
