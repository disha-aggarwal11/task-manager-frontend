import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BellRing, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import Layout from '../../components/Layout';
import Button from '../../components/Button';
import PriorityBadge from '../../components/PriorityBadge';
import AudioPlayer from '../../components/AudioPlayer';
import EnterpriseDataTable from '../../components/EnterpriseDataTable';
import api from '../../services/api';
import { getStoredUser, setStoredUser } from '../../utils/storage';
import { formatDueDate, getApiErrorMessage, getOverdueDays, PRIORITY_OPTIONS } from '../../utils/tasks';

const MdInProgress = () => {
  const [user, setUser] = useState(getStoredUser);
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [remindingId, setRemindingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadTasks = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [profileRes, tasksRes] = await Promise.allSettled([
        api.get('/profile'),
        api.get('/tasks/md/assigned?completed=false'),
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
      setError(getApiErrorMessage(err, 'Unable to load in-progress tasks.'));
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

  const sendReminder = useCallback(async (task) => {
    setRemindingId(task.id);
    setError('');
    setSuccess('');
    try {
      const res = await api.post(`/tasks/${task.id}/remind`, {});
      setTasks((prev) => prev.map((item) => (item.id === task.id ? res.data : item)));
      setSuccess(`Reminder sent to ${task.assignedToName || 'employee'} for "${task.title}".`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to send reminder.'));
    } finally {
      setRemindingId(null);
    }
  }, []);

  const columns = useMemo(
    () => [
      {
        key: 'dateGiven',
        label: 'Date of Task Given',
        filterPlaceholder: 'YYYY-MM-DD',
        render: (row) => <span className="whitespace-nowrap">{formatDueDate(row.dateGiven)}</span>,
      },
      {
        key: 'title',
        label: 'Task Details',
        filterValue: (row) => `${row.title || ''} ${row.description || ''}`,
        render: (row) => (
          <div className="min-w-[200px] space-y-1">
            <p className="font-semibold text-neutral-900">{row.title}</p>
            {row.description && row.description !== row.title && (
              <p className="text-[11px] text-neutral-500">{row.description}</p>
            )}
            <AudioPlayer audioUrl={row.audioUrl} />
          </div>
        ),
      },
      {
        key: 'assignedToName',
        label: 'Assigned To',
        filterValue: (row) => `${row.assignedToName || ''} ${row.assignedToDepartment || ''}`,
        render: (row) => (
          <div className="whitespace-nowrap">
            <p className="font-medium text-neutral-900">{row.assignedToName || '—'}</p>
            {row.assignedToDepartment && (
              <p className="text-[10px] text-neutral-500">{row.assignedToDepartment}</p>
            )}
          </div>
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
          <p className="max-w-[220px] text-[11px] text-neutral-600">
            {row.progressDetails || <span className="italic text-neutral-400">No update yet</span>}
          </p>
        ),
      },
      {
        key: 'reminder',
        label: 'Reminder',
        sortable: false,
        filterable: false,
        render: (row) => (
          <div className="flex flex-col items-start gap-1">
            <Button
              variant="primary"
              icon={BellRing}
              onClick={() => sendReminder(row)}
              isLoading={remindingId === row.id}
              loadingText="Sending..."
              className="h-8 px-2.5 text-[11px]"
            >
              Remind
            </Button>
            {row.reminderCount > 0 && (
              <span className="text-[10px] text-neutral-500 whitespace-nowrap">
                Sent {row.reminderCount}×
              </span>
            )}
          </div>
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
              to="/md"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
              aria-label="Back to MD Dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">
                Task In Progress
              </h1>
              <p className="text-xs text-neutral-500 sm:text-sm">
                Employee-wise progress for tasks assigned by MD. Use column filters to slice any field.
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
          emptyMessage="No MD-assigned tasks are currently in progress."
        />
      </div>
    </Layout>
  );
};

export default MdInProgress;
