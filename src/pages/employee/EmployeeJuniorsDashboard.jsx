import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, AlertCircle, RefreshCw } from 'lucide-react';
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
  getOverdueDays,
  isTaskCompleted,
  PRIORITY_OPTIONS,
} from '../../utils/tasks';

const EmployeeJuniorsDashboard = () => {
  const [user, setUser] = useState(getStoredUser);
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTasks = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [profileRes, tasksRes] = await Promise.allSettled([
        api.get('/profile'),
        api.get('/tasks/employee/juniors'),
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
      setError(getApiErrorMessage(err, 'Unable to load juniors\' tasks.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => loadTasks(), 0);
    return () => window.clearTimeout(timer);
  }, [loadTasks]);

  const columns = useMemo(
    () => [
      {
        key: 'dateGiven',
        label: 'Date of Task Given',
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
        filterValue: (row) => `${row.assignedByName || ''} ${row.assignedByDepartment || ''}`,
        render: (row) => (
          <div className="whitespace-nowrap">
            <p className="font-medium text-neutral-900">{row.assignedByName || 'MD / Admin'}</p>
            {row.assignedByDepartment && (
              <p className="text-[10px] text-neutral-500">{row.assignedByDepartment}</p>
            )}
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
          if (isTaskCompleted(row)) return <span className="text-[11px] font-medium text-[#1d5335]">Completed</span>;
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
        key: 'status',
        label: 'Status',
        sortable: false,
        filterValue: (row) => isTaskCompleted(row) ? 'complete' : 'pending',
        filterType: 'select',
        filterOptions: [
          { value: 'pending', label: 'Pending' },
          { value: 'complete', label: 'Complete' },
        ],
        render: (row) =>
          isTaskCompleted(row) ? (
            <span className="inline-flex items-center rounded-full bg-[#1d5335] px-2.5 py-1 text-[11px] font-semibold text-white">
              Complete
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-red-500 px-2.5 py-1 text-[11px] font-semibold text-white">
              Pending
            </span>
          ),
      },
    ],
    []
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
              <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">
                Juniors Task Dashboard
              </h1>
              <p className="text-xs text-neutral-500 sm:text-sm">
                Tasks of your direct reports/subordinates assigned by anyone (except you). Filter any column.
              </p>
            </div>
          </div>
          <Button variant="outline" icon={RefreshCw} onClick={loadTasks} className="h-9 px-3 text-xs">
            Refresh
          </Button>
        </div>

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
          emptyMessage="No tasks found for your subordinates."
        />
      </div>
    </Layout>
  );
};

export default EmployeeJuniorsDashboard;
