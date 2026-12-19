import { useMemo, useState } from 'react';
import { Building2, Users, Globe, Search, Check } from 'lucide-react';
import { getRoleLabel } from '../utils/roles';

const RecipientSelector = ({
  departments = [],
  employees = [],
  targetType,
  onTargetTypeChange,
  departmentId,
  onDepartmentChange,
  selectedEmployeeIds = [],
  onEmployeeIdsChange,
  allowAll = true,
  disabled = false,
}) => {
  const [search, setSearch] = useState('');

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return employees;
    return employees.filter(
      (emp) =>
        emp.username?.toLowerCase().includes(query) ||
        emp.email?.toLowerCase().includes(query) ||
        emp.departmentName?.toLowerCase().includes(query) ||
        emp.designation?.toLowerCase().includes(query)
    );
  }, [employees, search]);

  const toggleEmployee = (id) => {
    if (selectedEmployeeIds.includes(id)) {
      onEmployeeIdsChange(selectedEmployeeIds.filter((empId) => empId !== id));
    } else {
      onEmployeeIdsChange([...selectedEmployeeIds, id]);
    }
  };

  const selectAllFiltered = () => {
    const merged = Array.from(new Set([...selectedEmployeeIds, ...filteredEmployees.map((e) => e.id)]));
    onEmployeeIdsChange(merged);
  };

  const clearSelection = () => onEmployeeIdsChange([]);

  const selectedDept = departments.find((d) => String(d.id) === String(departmentId));

  const tabs = [
    { id: 'EMPLOYEES', label: 'Employee(s)', icon: Users },
    ...(allowAll ? [{ id: 'DEPARTMENT', label: 'Department', icon: Building2 }] : []),
    ...(allowAll ? [{ id: 'ALL', label: 'All Employees', icon: Globe }] : []),
  ];

  return (
    <div className="space-y-3 rounded-[14px] border border-neutral-200 bg-neutral-50/50 p-3.5">
      {/* Mode selector */}
      <div className="flex flex-wrap gap-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            disabled={disabled}
            onClick={() => onTargetTypeChange(id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              targetType === id
                ? 'bg-[#1d5335] text-white shadow-sm'
                : 'border border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* ALL Employees */}
      {targetType === 'ALL' && (
        <div className="rounded-xl border border-[#1d5335]/20 bg-[#1d5335]/5 px-3.5 py-2.5 text-xs text-[#1d5335]">
          Will be sent to <strong>all {employees.length} active employees</strong> in the company.
        </div>
      )}

      {/* Department */}
      {targetType === 'DEPARTMENT' && (
        <div className="space-y-2">
          <select
            aria-label="Select Department"
            value={departmentId}
            onChange={(e) => onDepartmentChange(e.target.value)}
            disabled={disabled}
            className="h-11 w-full rounded-[10px] border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10"
          >
            <option value="">Choose a department...</option>
            {departments.map((dept) => (
              <option key={dept.id} value={String(dept.id)}>
                {dept.name} ({dept.memberCount} {dept.memberCount === 1 ? 'member' : 'members'})
              </option>
            ))}
          </select>
          {selectedDept && (
            <p className="text-xs text-neutral-600">
              Will be sent to <strong>{selectedDept.memberCount}</strong> active member(s) in{' '}
              <strong>{selectedDept.name}</strong>.
            </p>
          )}
        </div>
      )}

      {/* Single / Multi Employees */}
      {targetType === 'EMPLOYEES' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employees by name, email, or dept..."
                disabled={disabled}
                className="h-9 w-full rounded-lg border border-neutral-200 bg-white pl-8 pr-3 text-xs text-neutral-900 focus:border-[#1d5335] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={selectAllFiltered}
              disabled={disabled || filteredEmployees.length === 0}
              className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-neutral-600 hover:bg-neutral-50"
            >
              Select All
            </button>
            {selectedEmployeeIds.length > 0 && (
              <button
                type="button"
                onClick={clearSelection}
                disabled={disabled}
                className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-red-600 hover:bg-red-50"
              >
                Clear ({selectedEmployeeIds.length})
              </button>
            )}
          </div>

          <div className="max-h-52 space-y-1 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-2">
            {filteredEmployees.length === 0 ? (
              <p className="py-4 text-center text-xs text-neutral-400">No employees found.</p>
            ) : (
              filteredEmployees.map((emp) => {
                const checked = selectedEmployeeIds.includes(emp.id);
                return (
                  <button
                    key={emp.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => toggleEmployee(emp.id)}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                      checked ? 'bg-[#1d5335]/10' : 'hover:bg-neutral-50'
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        checked
                          ? 'border-[#1d5335] bg-[#1d5335] text-white'
                          : 'border-neutral-300 bg-white'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-neutral-900">{emp.username}</p>
                      <p className="truncate text-[10px] text-neutral-500">
                        {getRoleLabel(emp.role)}
                        {emp.departmentName ? ` · ${emp.departmentName}` : ''}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default RecipientSelector;
