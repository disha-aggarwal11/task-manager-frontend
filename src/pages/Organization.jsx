import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Users,
  Plus,
  Pencil,
  Trash2,
  X,
  Shield,
  GitBranch,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import Layout from '../components/Layout';
import Button from '../components/Button';
import Input from '../components/Input';
import api from '../services/api';
import { getStoredUser, setStoredUser } from '../utils/storage';
import { getRoleBadgeClass, getRoleLabel, isExecutiveRole } from '../utils/roles';
import { getApiErrorMessage } from '../utils/tasks';

const ROLE_OPTIONS = [
  { value: 'EMPLOYEE', label: 'Employee' },
  { value: 'SUPERVISOR', label: 'Supervisor / Manager' },
  { value: 'MD', label: 'Managing Director (MD)' },
  { value: 'ADMIN', label: 'Administrator' },
];

const Organization = () => {
  const [user, setUser] = useState(getStoredUser);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [summary, setSummary] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [activeTab, setActiveTab] = useState('employees');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Department Modal
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [deptForm, setDeptForm] = useState({ name: '', code: '', description: '' });
  const [deptSaving, setDeptSaving] = useState(false);
  const [deptFormError, setDeptFormError] = useState('');

  // Employee Edit Modal
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [empForm, setEmpForm] = useState({
    role: 'EMPLOYEE',
    departmentId: '0',
    managerId: '0',
    designation: '',
    active: true,
  });
  const [empSaving, setEmpSaving] = useState(false);
  const [empFormError, setEmpFormError] = useState('');

  const canManage = isExecutiveRole(user?.role);

  const loadOrganization = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const profileRes = await api.get('/profile');
      const currentUser = profileRes.data;
      setUser(currentUser);
      setStoredUser(currentUser);

      const isExec = isExecutiveRole(currentUser?.role);
      const [deptRes, empRes, summaryRes] = await Promise.all([
        api.get('/departments'),
        api.get(isExec ? '/org/employees' : '/org/directory'),
        api.get('/org/summary'),
      ]);

      setDepartments(Array.isArray(deptRes.data) ? deptRes.data : []);
      setEmployees(Array.isArray(empRes.data) ? empRes.data : []);
      setSummary(summaryRes.data || null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load organization data.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadOrganization();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadOrganization]);

  const filteredEmployees = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      if (deptFilter !== 'ALL' && String(emp.departmentId || 'NONE') !== deptFilter) {
        return false;
      }
      const normalizedRole = emp.role === 'USER' ? 'EMPLOYEE' : emp.role || 'EMPLOYEE';
      if (roleFilter !== 'ALL' && normalizedRole !== roleFilter) {
        return false;
      }
      if (!query) return true;
      return (
        emp.username?.toLowerCase().includes(query) ||
        emp.email?.toLowerCase().includes(query) ||
        emp.designation?.toLowerCase().includes(query) ||
        emp.departmentName?.toLowerCase().includes(query)
      );
    });
  }, [employees, searchQuery, deptFilter, roleFilter]);

  const filteredDepartments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return departments;
    return departments.filter(
      (dept) =>
        dept.name?.toLowerCase().includes(query) ||
        dept.code?.toLowerCase().includes(query) ||
        dept.description?.toLowerCase().includes(query)
    );
  }, [departments, searchQuery]);

  // Department CRUD
  const openDeptModal = (dept = null) => {
    setEditingDept(dept);
    setDeptForm(
      dept
        ? {
            name: dept.name || '',
            code: dept.code || '',
            description: dept.description || '',
          }
        : { name: '', code: '', description: '' }
    );
    setDeptFormError('');
    setDeptModalOpen(true);
  };

  const handleSaveDept = async (event) => {
    event.preventDefault();
    if (!deptForm.name.trim()) {
      setDeptFormError('Department name is required.');
      return;
    }

    setDeptSaving(true);
    setDeptFormError('');
    setSuccess('');
    try {
      const payload = {
        name: deptForm.name.trim(),
        code: deptForm.code.trim() || null,
        description: deptForm.description.trim() || null,
      };
      if (editingDept) {
        await api.put(`/departments/${editingDept.id}`, payload);
        setSuccess('Department updated successfully.');
      } else {
        await api.post('/departments', payload);
        setSuccess('Department created successfully.');
      }
      setDeptModalOpen(false);
      await loadOrganization();
    } catch (err) {
      setDeptFormError(getApiErrorMessage(err, 'Unable to save department.'));
    } finally {
      setDeptSaving(false);
    }
  };

  const handleDeleteDept = async (dept) => {
    if (!window.confirm(`Delete department "${dept.name}"?`)) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/departments/${dept.id}`);
      setSuccess('Department deleted successfully.');
      await loadOrganization();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete department.'));
    }
  };

  // Employee Org Update
  const openEmpModal = (emp) => {
    setEditingEmp(emp);
    setEmpForm({
      role: emp.role === 'USER' ? 'EMPLOYEE' : emp.role || 'EMPLOYEE',
      departmentId: emp.departmentId ? String(emp.departmentId) : '0',
      managerId: emp.managerId ? String(emp.managerId) : '0',
      designation: emp.designation || '',
      active: emp.active !== false,
    });
    setEmpFormError('');
    setEmpModalOpen(true);
  };

  const handleSaveEmp = async (event) => {
    event.preventDefault();
    setEmpSaving(true);
    setEmpFormError('');
    setSuccess('');

    try {
      await api.put(`/org/employees/${editingEmp.id}`, {
        role: empForm.role,
        departmentId: Number(empForm.departmentId),
        managerId: Number(empForm.managerId),
        designation: empForm.designation.trim(),
        active: empForm.active,
      });
      setEmpModalOpen(false);
      setSuccess(`Updated ${editingEmp.username}'s organization settings.`);
      await loadOrganization();
    } catch (err) {
      setEmpFormError(getApiErrorMessage(err, 'Unable to update employee.'));
    } finally {
      setEmpSaving(false);
    }
  };

  return (
    <Layout user={user} searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <div className="space-y-4 p-3 pb-20 sm:space-y-6 sm:p-6 lg:pb-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-bold text-neutral-900 sm:text-2xl">
              <Building2 className="h-6 w-6 text-[#1d5335]" />
              Organization &amp; Departments
            </h1>
            <p className="mt-1 text-sm text-neutral-500">
              {canManage
                ? 'Manage departments, employee roles, and reporting manager hierarchy.'
                : 'View your company directory, departments, and reporting structure.'}
            </p>
          </div>
          {canManage && (
            <Button variant="primary" icon={Plus} onClick={() => openDeptModal()} className="h-10 px-4 text-xs">
              New Department
            </Button>
          )}
        </div>

        {success && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-[14px] border border-[#1d5335]/20 bg-[#1d5335]/5 px-4 py-3 text-sm text-[#1d5335]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-[14px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            { label: 'Total Employees', value: summary?.totalEmployees ?? 0, icon: Users, bg: 'bg-blue-50', color: 'text-blue-600' },
            { label: 'Departments', value: summary?.totalDepartments ?? 0, icon: Building2, bg: 'bg-[#1d5335]/10', color: 'text-[#1d5335]' },
            { label: 'Supervisors', value: summary?.totalSupervisors ?? 0, icon: GitBranch, bg: 'bg-amber-50', color: 'text-amber-600' },
            { label: 'MD / Admins', value: summary?.totalMds ?? 0, icon: Shield, bg: 'bg-purple-50', color: 'text-purple-600' },
          ].map(({ label, value, icon: Icon, bg, color }) => (
            <div
              key={label}
              className="rounded-[16px] border border-neutral-200/80 bg-white p-4 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">
                    {label}
                  </p>
                  <p className="mt-1 text-2xl font-bold text-neutral-900">
                    {isLoading ? '—' : value}
                  </p>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${bg}`}>
                  <Icon className={`h-5 w-5 ${color}`} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('employees')}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                activeTab === 'employees'
                  ? 'bg-[#1d5335] text-white'
                  : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
              }`}
            >
              Employees ({employees.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('departments')}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                activeTab === 'departments'
                  ? 'bg-[#1d5335] text-white'
                  : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
              }`}
            >
              Departments ({departments.length})
            </button>
          </div>

          {activeTab === 'employees' && (
            <div className="flex flex-wrap gap-2">
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                aria-label="Filter by department"
                className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-600 focus:border-[#1d5335] focus:outline-none"
              >
                <option value="ALL">All Departments</option>
                <option value="NONE">Unassigned</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={String(dept.id)}>
                    {dept.name}
                  </option>
                ))}
              </select>

              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                aria-label="Filter by role"
                className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-600 focus:border-[#1d5335] focus:outline-none"
              >
                <option value="ALL">All Roles</option>
                <option value="MD">MD</option>
                <option value="ADMIN">Admin</option>
                <option value="SUPERVISOR">Supervisor</option>
                <option value="EMPLOYEE">Employee</option>
              </select>
            </div>
          )}
        </div>

        {/* Employees Table */}
        {activeTab === 'employees' && (
          <section className="overflow-hidden rounded-[20px] border border-neutral-200/80 bg-white shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)]">
            {isLoading ? (
              <p className="p-8 text-center text-sm text-neutral-500">Loading employees...</p>
            ) : filteredEmployees.length === 0 ? (
              <p className="p-8 text-center text-sm text-neutral-500">No employees match your filter.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b border-neutral-100 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wide text-neutral-500">
                    <tr>
                      <th className="px-4 py-3">Employee</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Reports To (Manager)</th>
                      <th className="px-4 py-3">Status</th>
                      {canManage && <th className="px-4 py-3 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {filteredEmployees.map((emp) => (
                      <tr key={emp.id} className="hover:bg-neutral-50/60">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-neutral-900">{emp.username}</p>
                          <p className="text-xs text-neutral-500">
                            {emp.email}
                            {emp.designation ? ` · ${emp.designation}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getRoleBadgeClass(
                              emp.role
                            )}`}
                          >
                            {getRoleLabel(emp.role)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-neutral-700">
                          {emp.departmentName || (
                            <span className="text-neutral-400">Unassigned</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-neutral-700">
                          {emp.managerName || (
                            <span className="text-neutral-400">Top level / None</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              emp.active !== false
                                ? 'bg-[#1d5335]/10 text-[#1d5335]'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {emp.active !== false ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        {canManage && (
                          <td className="px-4 py-3 text-right">
                            <Button
                              variant="ghost"
                              icon={Pencil}
                              onClick={() => openEmpModal(emp)}
                              className="h-8 px-2.5 text-xs"
                            >
                              Manage
                            </Button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Departments Grid */}
        {activeTab === 'departments' && (
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {isLoading && (
              <div className="col-span-full rounded-[16px] border border-dashed border-neutral-200 bg-white p-8 text-center text-sm text-neutral-500">
                Loading departments...
              </div>
            )}

            {!isLoading &&
              filteredDepartments.map((dept) => (
                <article
                  key={dept.id}
                  className="flex flex-col rounded-[20px] border border-neutral-200/80 bg-white p-5 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-semibold text-neutral-900">{dept.name}</h2>
                        {dept.code && (
                          <span className="rounded-md bg-neutral-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-neutral-600">
                            {dept.code}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-neutral-500">
                        {dept.description || 'No description provided.'}
                      </p>
                    </div>
                    {canManage && (
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          onClick={() => openDeptModal(dept)}
                          className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                          aria-label={`Edit ${dept.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDept(dept)}
                          className="rounded-md p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Delete ${dept.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="mt-4 flex items-center gap-1.5 border-t border-neutral-100 pt-3 text-xs font-medium text-neutral-600">
                    <Users className="h-3.5 w-3.5 text-[#1d5335]" />
                    <span>
                      {dept.memberCount} {dept.memberCount === 1 ? 'member' : 'members'}
                    </span>
                  </div>
                </article>
              ))}

            {!isLoading && filteredDepartments.length === 0 && (
              <div className="col-span-full rounded-[16px] border border-dashed border-neutral-200 bg-white p-10 text-center">
                <Building2 className="mx-auto h-8 w-8 text-neutral-300" />
                <p className="mt-2 text-sm text-neutral-500">No departments created yet.</p>
                {canManage && (
                  <Button variant="primary" icon={Plus} onClick={() => openDeptModal()} className="mt-4 h-10 text-xs">
                    Create First Department
                  </Button>
                )}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Department Modal */}
      {deptModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/30 p-0 sm:items-center sm:p-4">
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            onClick={() => !deptSaving && setDeptModalOpen(false)}
            aria-label="Close modal"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="dept-modal-title"
            className="relative z-10 w-full max-w-md rounded-t-[24px] border border-neutral-200/80 bg-white p-5 shadow-xl sm:rounded-[20px] sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 id="dept-modal-title" className="text-lg font-semibold text-neutral-900">
                {editingDept ? 'Edit Department' : 'Create Department'}
              </h2>
              <button
                type="button"
                onClick={() => !deptSaving && setDeptModalOpen(false)}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {deptFormError && (
              <div role="alert" className="mb-4 rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {deptFormError}
              </div>
            )}

            <form onSubmit={handleSaveDept} className="space-y-4">
              <Input
                label="Department Name"
                name="dept-name"
                value={deptForm.name}
                onChange={(e) => setDeptForm((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Sales, Production, Accounts"
                disabled={deptSaving}
                required
              />
              <Input
                label="Short Code"
                name="dept-code"
                value={deptForm.code}
                onChange={(e) => setDeptForm((prev) => ({ ...prev, code: e.target.value }))}
                placeholder="e.g., SALES, PROD, ACC"
                disabled={deptSaving}
              />
              <div>
                <label htmlFor="dept-desc" className="mb-2 block text-sm font-medium text-neutral-700">
                  Description
                </label>
                <textarea
                  id="dept-desc"
                  rows={2}
                  value={deptForm.description}
                  onChange={(e) => setDeptForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Optional department responsibilities"
                  disabled={deptSaving}
                  className="w-full resize-none rounded-[10px] border border-neutral-200 bg-white px-3.5 py-2.5 text-sm text-neutral-900 focus:border-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button variant="ghost" onClick={() => setDeptModalOpen(false)} disabled={deptSaving} className="h-10">
                  Cancel
                </Button>
                <Button type="submit" isLoading={deptSaving} loadingText="Saving..." className="h-10">
                  {editingDept ? 'Save Changes' : 'Create Department'}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Employee Management Modal */}
      {empModalOpen && editingEmp && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/30 p-0 sm:items-center sm:p-4">
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            onClick={() => !empSaving && setEmpModalOpen(false)}
            aria-label="Close modal"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="emp-modal-title"
            className="relative z-10 w-full max-w-md rounded-t-[24px] border border-neutral-200/80 bg-white p-5 shadow-xl sm:rounded-[20px] sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 id="emp-modal-title" className="text-lg font-semibold text-neutral-900">
                  Manage {editingEmp.username}
                </h2>
                <p className="text-xs text-neutral-500">{editingEmp.email}</p>
              </div>
              <button
                type="button"
                onClick={() => !empSaving && setEmpModalOpen(false)}
                className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-100"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {empFormError && (
              <div role="alert" className="mb-4 rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {empFormError}
              </div>
            )}

            <form onSubmit={handleSaveEmp} className="space-y-4">
              <div>
                <label htmlFor="emp-role" className="mb-2 block text-sm font-medium text-neutral-700">
                  Role
                </label>
                <select
                  id="emp-role"
                  value={empForm.role}
                  onChange={(e) => setEmpForm((prev) => ({ ...prev, role: e.target.value }))}
                  disabled={empSaving}
                  className="h-12 w-full rounded-[10px] border border-neutral-200 bg-white px-3.5 text-sm text-neutral-900 focus:border-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10"
                >
                  {ROLE_OPTIONS.filter((opt) => opt.value !== 'ADMIN' || user?.role === 'ADMIN').map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Designation"
                name="emp-designation"
                value={empForm.designation}
                onChange={(e) => setEmpForm((prev) => ({ ...prev, designation: e.target.value }))}
                placeholder="e.g., Senior Supervisor, Accounts Executive"
                disabled={empSaving}
              />

              <div>
                <label htmlFor="emp-dept" className="mb-2 block text-sm font-medium text-neutral-700">
                  Department
                </label>
                <select
                  id="emp-dept"
                  value={empForm.departmentId}
                  onChange={(e) => setEmpForm((prev) => ({ ...prev, departmentId: e.target.value }))}
                  disabled={empSaving}
                  className="h-12 w-full rounded-[10px] border border-neutral-200 bg-white px-3.5 text-sm text-neutral-900 focus:border-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10"
                >
                  <option value="0">Unassigned</option>
                  {departments.map((dept) => (
                    <option key={dept.id} value={String(dept.id)}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="emp-manager" className="mb-2 block text-sm font-medium text-neutral-700">
                  Reporting Manager (for Juniors Dashboard)
                </label>
                <select
                  id="emp-manager"
                  value={empForm.managerId}
                  onChange={(e) => setEmpForm((prev) => ({ ...prev, managerId: e.target.value }))}
                  disabled={empSaving}
                  className="h-12 w-full rounded-[10px] border border-neutral-200 bg-white px-3.5 text-sm text-neutral-900 focus:border-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10"
                >
                  <option value="0">None (Top Level)</option>
                  {employees
                    .filter((candidate) => candidate.id !== editingEmp.id)
                    .map((candidate) => (
                      <option key={candidate.id} value={String(candidate.id)}>
                        {candidate.username} ({getRoleLabel(candidate.role)})
                      </option>
                    ))}
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-neutral-700">
                <input
                  type="checkbox"
                  checked={empForm.active}
                  onChange={(e) => setEmpForm((prev) => ({ ...prev, active: e.target.checked }))}
                  disabled={empSaving}
                  className="h-4 w-4 rounded border-neutral-300 text-[#1d5335] focus:ring-[#1d5335]/20"
                />
                Account Active
              </label>

              <div className="flex justify-end gap-2 pt-1">
                <Button variant="ghost" onClick={() => setEmpModalOpen(false)} disabled={empSaving} className="h-10">
                  Cancel
                </Button>
                <Button type="submit" isLoading={empSaving} loadingText="Saving..." className="h-10">
                  Save Changes
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </Layout>
  );
};

export default Organization;
