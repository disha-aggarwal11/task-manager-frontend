import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Users,
  ArrowRight,
  ShieldCheck,
  Briefcase,
  CheckCircle2,
  LogOut,
  Copy,
  Check,
} from 'lucide-react';
import Logo from '../components/Logo';
import Button from '../components/Button';
import api, { clearAuthHeader } from '../services/api';
import { clearSession, getStoredUser, setStoredUser } from '../utils/storage';
import { getRoleLabel, isExecutiveRole } from '../utils/roles';
import { getApiErrorMessage } from '../utils/tasks';

const DashboardType = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(getStoredUser);
  const [orgSummary, setOrgSummary] = useState(null);
  const [myOrg, setMyOrg] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isClaimingMd, setIsClaimingMd] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const [profileRes, summaryRes, orgRes] = await Promise.allSettled([
          api.get('/profile'),
          api.get('/org/summary'),
          api.get('/org/my-org'),
        ]);
        if (!active) return;
        if (profileRes.status === 'fulfilled' && profileRes.value.data) {
          setUser(profileRes.value.data);
          setStoredUser(profileRes.value.data);
        }
        if (summaryRes.status === 'fulfilled' && summaryRes.value.data) {
          setOrgSummary(summaryRes.value.data);
        }
        if (orgRes.status === 'fulfilled' && orgRes.value.data) {
          setMyOrg(orgRes.value.data);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    loadData();
    return () => {
      active = false;
    };
  }, []);

  const canAccessMd = isExecutiveRole(user?.role);

  const handleClaimInitialMd = async () => {
    setIsClaimingMd(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.post('/org/bootstrap-md');
      setUser(res.data);
      setStoredUser(res.data);

      // Refresh JWT so the new ROLE_MD claim is embedded immediately
      const refreshRes = await api.post('/auth/refresh-token');
      const newToken = refreshRes.data?.accessToken || refreshRes.data?.token;
      if (newToken) {
        localStorage.setItem('token', newToken);
      }
      if (refreshRes.data?.user) {
        setUser(refreshRes.data.user);
        setStoredUser(refreshRes.data.user);
      }

      setOrgSummary((prev) => (prev ? { ...prev, hasExecutive: true, totalMds: (prev.totalMds || 0) + 1 } : prev));
      setSuccess('MD role assigned successfully. You can now set up departments and employees.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to assign MD role.'));
    } finally {
      setIsClaimingMd(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local session even if cookie is already gone.
    }
    clearAuthHeader();
    clearSession();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#fafafa] font-sans text-neutral-900">
      <div
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_-20%,rgba(29,83,53,0.07),transparent)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Logo size="sm" layout="horizontal" showSubtitle={false} />
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-neutral-900">{user?.username || 'User'}</p>
              <p className="text-xs text-neutral-500">
                {getRoleLabel(user?.role)}
                {user?.departmentName ? ` · ${user.departmentName}` : ''}
              </p>
            </div>
            <Button variant="outline" icon={LogOut} onClick={handleLogout} className="h-9 px-3 text-xs">
              Log Out
            </Button>
          </div>
        </header>

        <main className="flex flex-1 flex-col justify-center py-10">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1d5335]/10 px-3.5 py-1 text-xs font-semibold text-[#1d5335]">
              <Building2 className="h-3.5 w-3.5" />
              Enterprise Workspace
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              Select Dashboard Type
            </h1>
            <p className="mx-auto mt-2 max-w-xl text-sm text-neutral-500 sm:text-base">
              Choose your workspace based on your role in the organization.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mx-auto mt-6 max-w-xl rounded-[14px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="mx-auto mt-6 flex max-w-xl items-center gap-2 rounded-[14px] border border-[#1d5335]/20 bg-[#1d5335]/5 px-4 py-3 text-sm text-[#1d5335]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {!isLoading && orgSummary && !orgSummary.hasExecutive && !canAccessMd && (
            <div className="mx-auto mt-6 max-w-2xl rounded-[20px] border border-amber-200 bg-amber-50 p-5 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-sm font-semibold text-neutral-900">
                First-time Company Setup
              </h2>
              <p className="mt-1 text-xs text-neutral-600">
                No Managing Director (MD) or Admin account exists yet. You can perform a one-time
                setup to become the organization&apos;s MD and manage departments, roles, and reporting lines.
              </p>
              <Button
                variant="primary"
                onClick={handleClaimInitialMd}
                isLoading={isClaimingMd}
                loadingText="Setting up MD..."
                className="mt-4 h-10 px-5 text-xs"
              >
                Set Up as Managing Director (MD)
              </Button>
            </div>
          )}

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {/* MD Dashboard Card */}
            <section
              className={`flex flex-col rounded-[24px] border bg-white p-7 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.08)] transition-all ${
                canAccessMd
                  ? 'border-[#1d5335]/30 hover:border-[#1d5335] hover:shadow-[0_12px_40px_-12px_rgba(29,83,53,0.18)]'
                  : 'border-neutral-200/80 opacity-85'
              }`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1d5335] text-white shadow-sm shadow-[#1d5335]/20">
                <Briefcase className="h-7 w-7" />
              </div>
              <h2 className="mt-5 text-xl font-bold text-neutral-900">MD Dashboard</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-neutral-500">
                Assign tasks to departments or employees, monitor progress with reminders, track
                completed &amp; inter-department tasks, broadcast company information, and manage
                organization hierarchy.
              </p>

              <ul className="mt-5 space-y-2 text-xs text-neutral-600">
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1d5335]" />
                  Organization &amp; Department Management
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1d5335]" />
                  Task Assignment, In Progress &amp; Completed (coming next)
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1d5335]" />
                  Inter-Dept Tracking &amp; Information Broadcast
                </li>
              </ul>

              <Button
                variant={canAccessMd ? 'primary' : 'outline'}
                fullWidth
                disabled={!canAccessMd}
                onClick={() => navigate('/md')}
                className="mt-6 h-11"
              >
                {canAccessMd ? (
                  <span className="inline-flex items-center gap-2">
                    Open MD Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </span>
                ) : (
                  'MD / Admin Role Required'
                )}
              </Button>
            </section>

            {/* Employee / Supervisor Dashboard Card */}
            <section className="flex flex-col rounded-[24px] border border-neutral-200/80 bg-white p-7 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.08)] transition-all hover:border-blue-400 hover:shadow-[0_12px_40px_-12px_rgba(59,130,246,0.16)]">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm shadow-blue-600/20">
                <Users className="h-7 w-7" />
              </div>
              <h2 className="mt-5 text-xl font-bold text-neutral-900">
                Employee / Supervisor Dashboard
              </h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-neutral-500">
                View pending tasks, submit completion details, assign tasks to colleagues, track
                tasks you gave to others, and monitor your juniors/subordinates&apos; tasks.
              </p>

              <ul className="mt-5 space-y-2 text-xs text-neutral-600">
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                  Personal Dashboard, My Tasks &amp; Calendar
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                  Assign to Others &amp; Track Progress
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                  Juniors Task View &amp; Completion Delay Tracking
                </li>
              </ul>

              <Button
                variant="secondary"
                fullWidth
                onClick={() => navigate('/employee')}
                className="mt-6 h-11 bg-blue-600 text-white hover:bg-blue-700 border-blue-600"
              >
                <span className="inline-flex items-center gap-2">
                  Open Employee Workspace
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Button>
            </section>
          </div>

          {orgSummary && (
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Employees', value: orgSummary.totalEmployees },
                { label: 'Departments', value: orgSummary.totalDepartments },
                { label: 'Supervisors', value: orgSummary.totalSupervisors },
                { label: 'MD / Admins', value: orgSummary.totalMds },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-[16px] border border-neutral-200/80 bg-white px-4 py-3 text-center"
                >
                  <p className="text-xl font-bold text-neutral-900">{stat.value}</p>
                  <p className="text-xs text-neutral-500">{stat.label}</p>
                </div>
              ))}
            </div>
          )}

          {/* Join Code Banner — shown only to MD/Admin so they can share it with employees */}
          {canAccessMd && myOrg?.joinCode && (
            <div className="mt-6 rounded-[20px] border border-[#1d5335]/25 bg-[#1d5335]/5 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#1d5335]">
                Your Organisation — {myOrg.name}
              </p>
              <p className="mt-1 text-xs text-neutral-600">
                Share this <strong>join code</strong> with your employees so they can register under your company:
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="rounded-xl border-2 border-[#1d5335]/30 bg-white px-5 py-2.5 font-mono text-xl font-bold tracking-widest text-[#1d5335]">
                  {myOrg.joinCode}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(myOrg.joinCode);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#1d5335]/30 bg-white px-3 text-xs font-medium text-[#1d5335] transition-colors hover:bg-[#1d5335]/10"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default DashboardType;
