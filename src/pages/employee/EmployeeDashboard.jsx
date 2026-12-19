import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  Send,
  Users,
  UserCheck,
  ArrowRight,
  ClipboardList,
} from 'lucide-react';
import Layout from '../../components/Layout';
import api from '../../services/api';
import { getStoredUser, setStoredUser } from '../../utils/storage';

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(getStoredUser);
  const [counts, setCounts] = useState({
    pending: 0,
    completed: 0,
    assignedByMe: 0,
    juniors: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  const loadSummary = useCallback(async () => {
    setIsLoading(true);
    try {
      const [profileRes, pendingRes, completedRes, assignedByMeRes, juniorsRes] =
        await Promise.allSettled([
          api.get('/profile'),
          api.get('/tasks/employee/pending'),
          api.get('/tasks/employee/completed'),
          api.get('/tasks/employee/assigned-by-me'),
          api.get('/tasks/employee/juniors'),
        ]);

      if (profileRes.status === 'fulfilled' && profileRes.value.data) {
        setUser(profileRes.value.data);
        setStoredUser(profileRes.value.data);
      }

      setCounts({
        pending: pendingRes.status === 'fulfilled' && Array.isArray(pendingRes.value.data) ? pendingRes.value.data.length : 0,
        completed: completedRes.status === 'fulfilled' && Array.isArray(completedRes.value.data) ? completedRes.value.data.length : 0,
        assignedByMe: assignedByMeRes.status === 'fulfilled' && Array.isArray(assignedByMeRes.value.data) ? assignedByMeRes.value.data.length : 0,
        juniors: juniorsRes.status === 'fulfilled' && Array.isArray(juniorsRes.value.data) ? juniorsRes.value.data.length : 0,
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => loadSummary(), 0);
    return () => window.clearTimeout(timer);
  }, [loadSummary]);

  const tiles = [
    {
      title: 'New Task Assignment to Others',
      description: 'Assign tasks to colleagues with priority, due days, and optional voice note.',
      icon: Send,
      to: '/employee/assign',
      color: 'bg-blue-600 text-white',
      border: 'hover:border-blue-400',
      badge: 'Assign',
    },
    {
      title: 'Pending Tasks',
      description: 'View all tasks assigned to you that are yet to be completed. Submit completion with delay reason.',
      icon: Clock,
      to: '/employee/pending',
      color: 'bg-amber-500 text-white',
      border: 'hover:border-amber-400',
      badge: isLoading ? '—' : `${counts.pending} pending`,
    },
    {
      title: 'Task Completed',
      description: 'Review all tasks you have completed, including delay details and completion dates.',
      icon: CheckCircle2,
      to: '/employee/completed',
      color: 'bg-[#1d5335] text-white',
      border: 'hover:border-[#1d5335]',
      badge: isLoading ? '—' : `${counts.completed} done`,
    },
    {
      title: 'Task Progress from Others',
      description: 'Track tasks you assigned to other employees — see pending and completed status.',
      icon: ClipboardList,
      to: '/employee/task-progress',
      color: 'bg-purple-600 text-white',
      border: 'hover:border-purple-400',
      badge: isLoading ? '—' : `${counts.assignedByMe} assigned`,
    },
    {
      title: 'Juniors Task Dashboard',
      description: 'Monitor all tasks of your direct reports/subordinates assigned by anyone (except you).',
      icon: Users,
      to: '/employee/juniors',
      color: 'bg-teal-600 text-white',
      border: 'hover:border-teal-400',
      badge: isLoading ? '—' : `${counts.juniors} tasks`,
    },
  ];

  return (
    <Layout user={user}>
      <div className="space-y-6 p-3 pb-20 sm:p-6 lg:pb-6">
        <section className="rounded-[20px] border border-neutral-200/80 bg-white p-5 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
            Employee / Supervisor Workspace
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-neutral-900">
            Employee Dashboard
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Manage your tasks, assign work to colleagues, track progress, and monitor your team from one place.
          </p>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tiles.map(({ title, description, icon: Icon, to, color, border, badge }) => (
            <button
              key={title}
              type="button"
              onClick={() => navigate(to)}
              className={`group flex flex-col rounded-[20px] border border-neutral-200/80 bg-white p-5 text-left shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] transition-all ${border} hover:shadow-md`}
            >
              <div className="flex w-full items-start justify-between gap-3">
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-sm ${color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[11px] font-semibold text-neutral-700">
                  {badge}
                </span>
              </div>
              <h2 className="mt-4 text-base font-bold text-neutral-900">{title}</h2>
              <p className="mt-1.5 flex-1 text-xs leading-relaxed text-neutral-500">{description}</p>
              <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                <span>Open</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </Layout>
  );
};

export default EmployeeDashboard;
