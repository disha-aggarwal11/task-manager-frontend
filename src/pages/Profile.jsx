import { useCallback, useEffect, useState } from 'react';
import { User, Mail, Calendar, Settings, Save, X, ShieldCheck, Building2, GitBranch } from 'lucide-react';
import Layout from '../components/Layout';
import Button from '../components/Button';
import Input from '../components/Input';
import PasswordInput from '../components/PasswordInput';
import api from '../services/api';
import { getStoredUser, setStoredUser } from '../utils/storage';
import { getApiErrorMessage } from '../utils/tasks';
import { getRoleLabel } from '../utils/roles';

const getInitials = (user) => {
  if (!user) return 'U';
  if (user.username) return user.username.slice(0, 2).toUpperCase();
  if (user.name) {
    return user.name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }
  if (user.email) return user.email[0].toUpperCase();
  return 'U';
};

const Profile = () => {
  const [user, setUser] = useState(getStoredUser);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dashboard, setDashboard] = useState(null);

  const [profileForm, setProfileForm] = useState({
    username: user?.username || '',
    email: user?.email || '',
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const [profileRes, dashboardRes] = await Promise.allSettled([
        api.get('/profile'),
        api.get('/dashboard'),
      ]);

      if (profileRes.status === 'fulfilled' && profileRes.value.data) {
        const profileData = profileRes.value.data;
        setUser(profileData);
        setProfileForm({
          username: profileData.username || '',
          email: profileData.email || '',
        });
        setStoredUser(profileData);
      }

      if (dashboardRes.status === 'fulfilled') {
        setDashboard(dashboardRes.value.data);
      }

      if (profileRes.status === 'rejected') {
        throw profileRes.reason;
      }
    } catch {
      setError('Unable to load profile. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadProfile();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadProfile]);

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setProfileForm((current) => ({ ...current, [name]: value }));
  };

  const handleSave = async (event) => {
    event.preventDefault();

    if (!profileForm.username.trim() || !profileForm.email.trim()) {
      setError('Username and email are required.');
      return;
    }

    setIsSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await api.put('/profile', {
        username: profileForm.username.trim(),
        email: profileForm.email.trim(),
      });
      const updated = response.data;
      if (updated.accessToken) {
        localStorage.setItem('token', updated.accessToken);
      }
      const nextUser = {
        ...user,
        id: updated.id,
        username: updated.username,
        email: updated.email,
        createdAt: updated.createdAt,
        role: updated.role,
        designation: updated.designation,
        departmentId: updated.departmentId,
        departmentName: updated.departmentName,
        managerId: updated.managerId,
        managerName: updated.managerName,
        active: updated.active,
        organisationId: updated.organisationId ?? user?.organisationId,
        organisationName: updated.organisationName ?? user?.organisationName,
        joinCode: updated.joinCode ?? user?.joinCode,
      };
      setUser(nextUser);
      setStoredUser(nextUser);
      setSuccess('Profile updated successfully.');
      setIsEditing(false);
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'Unable to update profile. Please try again.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setProfileForm({
      username: user?.username || '',
      email: user?.email || '',
    });
    setIsEditing(false);
    setError('');
    setSuccess('');
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!passwordForm.currentPassword) {
      setPasswordError('Current password is required.');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await api.put('/profile/password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordSuccess('Password updated successfully.');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (changeError) {
      setPasswordError(getApiErrorMessage(changeError, 'Unable to update password.'));
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const joinDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Not recorded';

  return (
    <Layout user={user} hasNotifications={(dashboard?.overdueTasks ?? 0) > 0}>
      <div className="space-y-4 p-3 pb-20 sm:space-y-6 sm:p-6 lg:pb-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">Profile</h1>
            <p className="mt-1 text-sm text-neutral-500">Manage your account settings</p>
          </div>
        </div>

        {success && (
          <div
            role="status"
            className="rounded-[16px] border border-[#1d5335]/20 bg-[#1d5335]/5 px-4 py-3 text-sm text-[#1d5335]"
          >
            {success}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-[16px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
          {/* Profile Card */}
          <section className="rounded-[20px] border border-neutral-200/80 bg-white p-5 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)]">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#1d5335] text-2xl font-bold text-white">
                {getInitials(user)}
              </div>
              <h2 className="mt-4 text-xl font-semibold text-neutral-900">
                {isLoading ? '...' : user?.username || 'User'}
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                {isLoading ? '...' : user?.email || 'No email'}
              </p>
              <div className="mt-4 flex items-center gap-1.5 text-xs text-neutral-400">
                <Calendar className="h-3.5 w-3.5" />
                <span>Joined {joinDate}</span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-neutral-100 pt-6">
              <div className="text-center">
                <p className="text-lg font-bold text-neutral-900">
                  {isLoading ? '—' : dashboard?.totalTasks ?? 0}
                </p>
                <p className="text-[10px] text-neutral-500">Total Tasks</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-[#1d5335]">
                  {isLoading ? '—' : dashboard?.completedTasks ?? 0}
                </p>
                <p className="text-[10px] text-neutral-500">Completed</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-amber-600">
                  {isLoading ? '—' : dashboard?.pendingTasks ?? 0}
                </p>
                <p className="text-[10px] text-neutral-500">Pending</p>
              </div>
            </div>
          </section>

          {/* Account Information */}
          <section className="rounded-[20px] border border-neutral-200/80 bg-white p-5 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] lg:col-span-2">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-neutral-600" />
                <h2 className="text-base font-semibold text-neutral-900">Account Information</h2>
              </div>
              {!isEditing && (
                <Button
                  variant="ghost"
                  onClick={() => setIsEditing(true)}
                  className="h-9 px-3 text-xs"
                >
                  Edit Profile
                </Button>
              )}
            </div>

            {isLoading && <p className="text-sm text-neutral-500">Loading profile...</p>}

            {!isLoading && !isEditing && (
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-lg border border-neutral-100 p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
                    <User className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-neutral-500">Username</p>
                    <p className="mt-0.5 text-sm font-semibold text-neutral-900">
                      {user?.username || 'Not set'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-lg border border-neutral-100 p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-50">
                    <Mail className="h-5 w-5 text-purple-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-neutral-500">Email Address</p>
                    <p className="mt-0.5 text-sm font-semibold text-neutral-900">
                      {user?.email || 'Not set'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-lg border border-neutral-100 p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1d5335]/10">
                    <Calendar className="h-5 w-5 text-[#1d5335]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-neutral-500">Member Since</p>
                    <p className="mt-0.5 text-sm font-semibold text-neutral-900">{joinDate}</p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex items-start gap-3 rounded-lg border border-neutral-100 p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50">
                      <Building2 className="h-5 w-5 text-amber-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-neutral-500">Role &amp; Department</p>
                      <p className="mt-0.5 text-sm font-semibold text-neutral-900">
                        {getRoleLabel(user?.role)}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {user?.departmentName || 'No department assigned'}
                        {user?.designation ? ` · ${user.designation}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-lg border border-neutral-100 p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50">
                      <GitBranch className="h-5 w-5 text-indigo-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-neutral-500">Reports To</p>
                      <p className="mt-0.5 text-sm font-semibold text-neutral-900">
                        {user?.managerName || 'Top level / None'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {!isLoading && isEditing && (
              <form onSubmit={handleSave} className="space-y-4">
                <Input
                  label="Username"
                  name="username"
                  value={profileForm.username}
                  onChange={handleFormChange}
                  placeholder="Enter username"
                  disabled={isSaving}
                  required
                />

                <Input
                  label="Email Address"
                  name="email"
                  type="email"
                  value={profileForm.email}
                  onChange={handleFormChange}
                  placeholder="Enter email"
                  disabled={isSaving}
                  required
                />

                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                  <Button
                    variant="ghost"
                    onClick={handleCancel}
                    disabled={isSaving}
                    icon={X}
                    className="h-10"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    isLoading={isSaving}
                    loadingText="Saving..."
                    icon={Save}
                    className="h-10"
                  >
                    Save Changes
                  </Button>
                </div>
              </form>
            )}
          </section>
        </div>

        {/* Security / Change Password */}
        <section className="rounded-[20px] border border-neutral-200/80 bg-white p-5 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)]">
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#1d5335]" />
            <h2 className="text-base font-semibold text-neutral-900">Change Password</h2>
          </div>

          {passwordSuccess && (
            <div
              role="status"
              className="mb-4 rounded-[12px] border border-[#1d5335]/20 bg-[#1d5335]/5 px-4 py-2.5 text-sm text-[#1d5335]"
            >
              {passwordSuccess}
            </div>
          )}

          {passwordError && (
            <div
              role="alert"
              className="mb-4 rounded-[12px] border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
            >
              {passwordError}
            </div>
          )}

          <form onSubmit={handlePasswordChange} className="grid gap-4 sm:grid-cols-3">
            <PasswordInput
              label="Current Password"
              name="currentPassword"
              autoComplete="current-password"
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))
              }
              disabled={isUpdatingPassword}
              required
            />
            <PasswordInput
              label="New Password"
              name="newPassword"
              autoComplete="new-password"
              value={passwordForm.newPassword}
              onChange={(e) =>
                setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))
              }
              helperText="At least 8 characters"
              disabled={isUpdatingPassword}
              required
            />
            <PasswordInput
              label="Confirm Password"
              name="confirmPassword"
              autoComplete="new-password"
              value={passwordForm.confirmPassword}
              onChange={(e) =>
                setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))
              }
              disabled={isUpdatingPassword}
              required
            />
            <div className="sm:col-span-3 sm:flex sm:justify-end">
              <Button
                type="submit"
                isLoading={isUpdatingPassword}
                loadingText="Updating..."
                className="h-10"
              >
                Update Password
              </Button>
            </div>
          </form>
        </section>
      </div>
    </Layout>
  );
};

export default Profile;
