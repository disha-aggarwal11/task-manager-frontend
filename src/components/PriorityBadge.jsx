import { getPriorityBadgeClass, getPriorityLabel } from '../utils/tasks';

const PriorityBadge = ({ priority, className = '' }) => (
  <span
    className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${getPriorityBadgeClass(
      priority
    )} ${className}`}
  >
    {getPriorityLabel(priority)}
  </span>
);

export default PriorityBadge;
