export const isExecutiveRole = (role) => role === 'MD' || role === 'ADMIN';

export const isSupervisorRole = (role) =>
  role === 'SUPERVISOR' || role === 'MD' || role === 'ADMIN';

export const getRoleLabel = (role) => {
  switch ((role || 'EMPLOYEE').toUpperCase()) {
    case 'MD':
      return 'Managing Director (MD)';
    case 'ADMIN':
      return 'Administrator';
    case 'SUPERVISOR':
      return 'Supervisor / Manager';
    case 'USER':
    case 'EMPLOYEE':
    default:
      return 'Employee';
  }
};

export const getRoleBadgeClass = (role) => {
  switch ((role || 'EMPLOYEE').toUpperCase()) {
    case 'MD':
      return 'bg-[#1d5335] text-white border-[#1d5335]';
    case 'ADMIN':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'SUPERVISOR':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    default:
      return 'bg-neutral-100 text-neutral-700 border-neutral-200';
  }
};
