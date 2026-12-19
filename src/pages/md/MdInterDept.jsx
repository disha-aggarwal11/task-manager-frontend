import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowLeftRight, RefreshCw, AlertCircle } from 'lucide-react';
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
  getExtraDaysTaken,
  getOverdueDays,
  PRIORITY_OPTIONS,
} from '../../utils/tasks';

const TAB_IN_PROGRESS = 'in-progress';
const TAB_COMPLETED = 'completed';

const MdInterDept = () => {
  const [user, setUser] = useState(getStoredUser);
  const [activeTab, setActiveTab] = useState(TAB_IN_PROGRESS);
  const [inProgressTasks, setInProgressTasks] = useState([]);
  const [completedTasks, setCompletedTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTasks = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const [profileRes, inProgRes, compRes] = await Promise.allSettled([
        api.get('/profile'),
        api.get('/tasks/md/inter-dept?completed=false'),
        api.get('/tasks/md/inter-dept?completed=true'),
      ]);
      if (profileRes.status === 'fulfilled' && profileRes.value.data) {
        setUser(profileRes.value.data);
        setStoredUser(profileRes.value.data);
      }
      if (inProgRes.status === 'fulfilled' && Array.isArray(inProgRes.value.data)) {
        setInProgressTasks(inProgRes.value.data);
      } else if (inProgRes.status === 'rejected') {
        setInProgressTasks([]);
      }
      if (compRes.status === 'fulfilled' && Array.isArray(compRes.value.data)) {
        setCompletedTasks(compRes.value.data);
      } else if (compRes.status === 'rejected') {
        setCompletedTasks([]);
      }
      if (inProgRes.status === 'rejected' && compRes.status === 'rejected') {
        throw inProgRes.reason;
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load inter-department tasks.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => loadTasks(), 0);
    return () => window.clearTimeout(timer);
  }, [loadTasks]);

  const inProgressColumns = useMemo(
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
            <p className="font-medium text-neutral-900">{row.assignedByName || '—'}</p>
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
          <p className="max-w-[200px] text-[11px] text-neutral-600">
            {row.progressDetails || <span className="italic text-neutral-400">No update yet</span>}
          </p>
        ),
      },
    ],
    []
  );

  const completedColumns = useMemo(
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
            <p className="font-medium text-neutral-900">{row.assignedByName || '—'}</p>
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
        key: 'completedAt',
        label: 'Date of Completion',
        filterPlaceholder: 'YYYY-MM-DD',
        render: (row) => (
          <span className="whitespace-nowrap font-medium text-[#1d5335]">
            {formatDueDate(row.completedAt)}
          </span>
        ),
      },
      {
        key: 'extraDaysTaken',
        label: 'Extra Days Taken',
        sortValue: (row) => getExtraDaysTaken(row),
        filterValue: (row) => {
          const days = getExtraDaysTaken(row);
          return days > 0 ? `${days} days late` : 'On time';
        },
        render: (row) => {
          const days = getExtraDaysTaken(row);
          return days > 0 ? (
            <span className="inline-flex rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 whitespace-nowrap">
              +{days} {days === 1 ? 'day' : 'days'}
            </span>
          ) : (
            <span className="text-[11px] font-medium text-[#1d5335] whitespace-nowrap">On time</span>
          );
        },
      },
      {
        key: 'reasonForDelay',
        label: 'Reason for Delay',
        filterPlaceholder: 'Search reason...',
        render: (row) => (
          <p className="max-w-[200px] text-[11px] text-neutral-600">
            {row.reasonForDelay || <span className="text-neutral-400">—</span>}
          </p>
        ),
      },
    ],
    []
  );

  return (
    <Layout user={user}>
      <div className="space-y-4 p-3 pb-20 sm:p-6 lg:pb-6">
        {/* Header */}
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
                Inter Dept. Task Details
              </h1>
              <p className="text-xs text-neutral-500 sm:text-sm">
                Tasks assigned by employees to each other across departments. Filter any column directly.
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

        {/* Tabs */}
        <div className="flex gap-1 rounded-[14px] border border-neutral-200/80 bg-neutral-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab(TAB_IN_PROGRESS)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
              activeTab === TAB_IN_PROGRESS
                ? 'bg-white text-amber-700 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-700'
            }`}
          >
            <ArrowLeftRight className="h-4 w-4" />
            In Progress
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              activeTab === TAB_IN_PROGRESS ? 'bg-amber-100 text-amber-700' : 'bg-neutral-200 text-neutral-600'
            }`}>
              {inProgressTasks.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab(TAB_COMPLETED)}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
              activeTab === TAB_COMPLETED
                ? 'bg-white text-[#1d5335] shadow-sm'
                : 'text-neutral-500 hover:text-neutral-700'
            }`}
          >
            <ArrowLeftRight className="h-4 w-4" />
            Completed
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              activeTab === TAB_COMPLETED ? 'bg-[#1d5335]/10 text-[#1d5335]' : 'bg-neutral-200 text-neutral-600'
            }`}>
              {completedTasks.length}
            </span>
          </button>
        </div>

        {/* Table */}
        {activeTab === TAB_IN_PROGRESS && (
          <EnterpriseDataTable
            columns={inProgressColumns}
            data={inProgressTasks}
            isLoading={isLoading}
            defaultSortKey="dueDate"
            defaultSortDir="asc"
            emptyMessage="No inter-department tasks currently in progress."
          />
        )}

        {activeTab === TAB_COMPLETED && (
          <EnterpriseDataTable
            columns={completedColumns}
            data={completedTasks}
            isLoading={isLoading}
            defaultSortKey="completedAt"
            defaultSortDir="desc"
            emptyMessage="No inter-department tasks completed yet."
          />
        )}
      </div>
    </Layout>
  );
};

export default MdInterDept;
