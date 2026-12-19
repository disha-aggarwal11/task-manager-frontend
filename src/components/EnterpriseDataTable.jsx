import { useMemo, useState } from 'react';
import { Filter, X, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

const getCellString = (row, column) => {
  if (typeof column.filterValue === 'function') {
    const value = column.filterValue(row);
    return value == null ? '' : String(value);
  }
  const value = row[column.key];
  return value == null ? '' : String(value);
};

const EnterpriseDataTable = ({
  columns,
  data = [],
  isLoading = false,
  emptyMessage = 'No records found.',
  defaultSortKey = null,
  defaultSortDir = 'desc',
}) => {
  const [filters, setFilters] = useState({});
  const [sortKey, setSortKey] = useState(defaultSortKey);
  const [sortDir, setSortDir] = useState(defaultSortDir);

  const activeFilterCount = Object.values(filters).filter((v) => v && String(v).trim() !== '').length;

  const processedRows = useMemo(() => {
    let rows = [...data];

    columns.forEach((col) => {
      const rawFilter = filters[col.key];
      if (!rawFilter || !String(rawFilter).trim()) return;
      const needle = String(rawFilter).trim().toLowerCase();

      if (col.filterType === 'select') {
        rows = rows.filter((row) => getCellString(row, col).toLowerCase() === needle);
      } else {
        rows = rows.filter((row) => getCellString(row, col).toLowerCase().includes(needle));
      }
    });

    if (sortKey) {
      const sortCol = columns.find((c) => c.key === sortKey);
      if (sortCol) {
        rows.sort((a, b) => {
          const valA = typeof sortCol.sortValue === 'function' ? sortCol.sortValue(a) : a[sortKey];
          const valB = typeof sortCol.sortValue === 'function' ? sortCol.sortValue(b) : b[sortKey];

          if (valA == null && valB == null) return 0;
          if (valA == null) return 1;
          if (valB == null) return -1;

          const cmp =
            typeof valA === 'number' && typeof valB === 'number'
              ? valA - valB
              : String(valA).localeCompare(String(valB));
          return sortDir === 'asc' ? cmp : -cmp;
        });
      }
    }

    return rows;
  }, [data, columns, filters, sortKey, sortDir]);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearAllFilters = () => setFilters({});

  return (
    <div className="overflow-hidden rounded-[20px] border border-neutral-200/80 bg-white shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-neutral-500">
          <Filter className="h-3.5 w-3.5 text-[#1d5335]" />
          <span>
            Showing <strong className="text-neutral-900">{processedRows.length}</strong> of{' '}
            <strong className="text-neutral-900">{data.length}</strong> records
          </span>
          {activeFilterCount > 0 && (
            <span className="rounded-full bg-[#1d5335]/10 px-2 py-0.5 text-[10px] font-semibold text-[#1d5335]">
              {activeFilterCount} filter{activeFilterCount > 1 ? 's' : ''} active
            </span>
          )}
        </div>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-900"
          >
            <X className="h-3 w-3" />
            Clear Filters
          </button>
        )}
      </div>

      {/* Scrollable Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] text-left text-xs">
          <thead>
            {/* Header Row */}
            <tr className="border-b border-neutral-100 bg-[#1d5335] text-[11px] font-semibold uppercase tracking-wide text-white">
              {columns.map((col) => (
                <th key={col.key} className={`px-3 py-3 align-middle ${col.headerClassName || ''}`}>
                  {col.sortable !== false ? (
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className="inline-flex items-center gap-1 text-left uppercase tracking-wide text-white/95 hover:text-white"
                    >
                      <span>{col.label}</span>
                      {sortKey === col.key ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="h-3 w-3 shrink-0" />
                        ) : (
                          <ArrowDown className="h-3 w-3 shrink-0" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 shrink-0 opacity-50" />
                      )}
                    </button>
                  ) : (
                    <span>{col.label}</span>
                  )}
                </th>
              ))}
            </tr>

            {/* Per-column Filter Row */}
            <tr className="border-b border-neutral-200 bg-neutral-50">
              {columns.map((col) => (
                <th key={`filter-${col.key}`} className="px-2 py-2 font-normal">
                  {col.filterable === false ? (
                    <div className="h-7" />
                  ) : col.filterType === 'select' ? (
                    <select
                      aria-label={`Filter ${col.label}`}
                      value={filters[col.key] || ''}
                      onChange={(e) => handleFilterChange(col.key, e.target.value)}
                      className="h-7 w-full rounded-md border border-neutral-200 bg-white px-2 text-[11px] text-neutral-700 focus:border-[#1d5335] focus:outline-none"
                    >
                      <option value="">All</option>
                      {(col.filterOptions || []).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      aria-label={`Filter ${col.label}`}
                      value={filters[col.key] || ''}
                      onChange={(e) => handleFilterChange(col.key, e.target.value)}
                      placeholder={col.filterPlaceholder || 'Filter...'}
                      className="h-7 w-full rounded-md border border-neutral-200 bg-white px-2 text-[11px] text-neutral-700 placeholder:text-neutral-400 focus:border-[#1d5335] focus:outline-none"
                    />
                  )}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-neutral-100">
            {isLoading && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-neutral-500">
                  Loading records...
                </td>
              </tr>
            )}

            {!isLoading && processedRows.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-neutral-500">
                  {emptyMessage}
                </td>
              </tr>
            )}

            {!isLoading &&
              processedRows.map((row, index) => (
                <tr key={row.id ?? index} className="align-top transition-colors hover:bg-neutral-50/70">
                  {columns.map((col) => (
                    <td key={col.key} className={`px-3 py-3 text-neutral-700 ${col.cellClassName || ''}`}>
                      {typeof col.render === 'function' ? col.render(row) : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default EnterpriseDataTable;
