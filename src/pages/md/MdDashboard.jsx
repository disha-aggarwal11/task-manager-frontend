import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Send,
  Clock,
  CheckCircle2,
  Megaphone,
  ArrowLeftRight,
  Building2,
  ArrowRight,
} from 'lucide-react';
import Layout from '../../components/Layout';
import api from '../../services/api';
import { getStoredUser, setStoredUser } from '../../utils/storage';
import { isExecutiveRole } from '../../utils/roles';

const MdDashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(getStoredUser);
  const [counts, setCounts] = useState({
    inProgress: 0,
    completed: 0,
    interDeptInProgress: 0,
    interDeptCompleted: 0,
    departments: 0,
    employees: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  const loadSummary = useCallback(async () => {
    setIsLoading(true);
    try {
      const [profileRes, inProgRes, compRes, interProgRes, interCompRes, orgRes] =
        await Promise.allSettled([
          api.get('/profile'),
          api.get('/tasks/md/assigned?completed=false'),
          api.get('/tasks/md/assigned?completed=true'),
          api.get('/tasks/md/inter-dept?completed=false'),
          api.get('/tasks/md/inter-dept?completed=true'),
          api.get('/org/summary'),
        ]);

      if (profileRes.status === 'fulfilled' && profileRes.value.data) {
        setUser(profileRes.value.data);
        setStoredUser(profileRes.value.data);
      }

      setCounts({
        inProgress: inProgRes.status === 'fulfilled' && Array.isArray(inProgRes.value.data) ? inProgRes.value.data.length : 0,
        completed: compRes.status === 'fulfilled' && Array.isArray(compRes.value.data) ? compRes.value.data.length : 0,
        interDeptInProgress: interProgRes.status === 'fulfilled' && Array.isArray(interProgRes.value.data) ? interProgRes.value.data.length : 0,
        interDeptCompleted: interCompRes.status === 'fulfilled' && Array.isArray(interCompRes.value.data) ? interCompRes.value.data.length : 0,
        departments: orgRes.status === 'fulfilled' ? orgRes.value.data?.totalDepartments ?? 0 : 0,
        employees: orgRes.status === 'fulfilled' ? orgRes.value.data?.activeEmployees ?? 0 : 0,
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadSummary();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSummary]);

  if (!isExecutiveRole(user?.role)) {
    return (
      <Layout user={user}>
        <div className="p-6">
          <div className="rounded-[20px] border border-red-200 bg-red-50 p-6 text-center">
            <h1 className="text-lg font-bold text-red-800">MD / Admin Access Required</h1>
            <p className="mt-1 text-sm text-red-600">
              Only the Managing Director or Administrator can access this workspace.
            </p>
          </div>
        </div>
      </Layout>
    );
  }

  const tiles = [
    {
      title: 'New Task Assignment',
      description: 'Assign tasks with manual notes or audio clip to a department, employee(s), or everyone.',
      icon: Send,
      to: '/md/assign',
      color: 'bg-[#1d5335] text-white',
      border: 'hover:border-[#1d5335]',
      badge: 'Create & Send',
    },
    {
      title: 'Task In Progress',
      description: 'Monitor tasks assigned by MD, check overdue periods, view employee progress, and send reminders.',
      icon: Clock,
      to: '/md/in-progress',
      color: 'bg-amber-500 text-white',
      border: 'hover:border-amber-400',
      badge: isLoading ? '—' : `${counts.inProgress} active`,
    },
    {
      title: 'Task Completed',
      description: 'Review completed tasks sorted by latest completion date, extra days taken, and delay reasons.',
      icon: CheckCircle2,
      to: '/md/completed',
      color: 'bg-emerald-600 text-white',
      border: 'hover:border-emerald-400',
      badge: isLoading ? '—' : `${counts.completed} done`,
    },
    {
      title: 'Information Given',
      description: 'Broadcast notices and audio updates to a person, department, or the entire organization (Phase 4).',
      icon: Megaphone,
      to: '/md/information',
      color: 'bg-blue-600 text-white',
      border: 'hover:border-blue-400',
      badge: 'Phase 4',
      comingSoon: true,
    },
    {
      title: 'Inter Dept. Task Details',
      description: 'Track tasks assigned by employees to each other — both in progress and completed (Phase 4).',
      icon: ArrowLeftRight,
      to: '/md/inter-dept',
      color: 'bg-purple-600 text-white',
      border: 'hover:border-purple-400',
      badge: isLoading ? '—' : `${counts.interDeptInProgress + counts.interDeptCompleted} total`,
      comingSoon: true,
    },
    {
      title: 'Organization & Depts',
      description: 'Manage company departments, employee roles, designations, and reporting manager hierarchy.',
      icon: Building2,
      to: '/organization',
      color: 'bg-neutral-800 text-white',
      border: 'hover:border-neutral-400',
      badge: isLoading ? '—' : `${counts.departments} depts · ${counts.employees} staff`,
    },
  ];

  return (
    <Layout user={user}>
      <div className="space-y-6 p-3 pb-20 sm:p-6 lg:pb-6">
        <section className="rounded-[20px] border border-neutral-200/80 bg-white p-5 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#1d5335]">
            Managing Director Workspace
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-neutral-900">
            MD Dashboard
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Assign company tasks, track progress with reminders, and oversee every department from one place.
          </p>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tiles.map(({ title, description, icon: Icon, to, color, border, badge, comingSoon }) => (
            <button
              key={title}
              type="button"
              disabled={comingSoon}
              onClick={() => !comingSoon && navigate(to)}
              className={`group flex flex-col rounded-[20px] border border-neutral-200/80 bg-white p-5 text-left shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] transition-all ${
                comingSoon ? 'cursor-not-allowed opacity-70' : `${border} hover:shadow-md`
              }`}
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

              <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#1d5335]">
                <span>{comingSoon ? 'Coming in Phase 4' : 'Open'}</span>
                {!comingSoon && <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />}
              </div>
            </button>
          ))}
        </div>
      </div>
    </Layout>
  );
};

export default MdDashboard;
