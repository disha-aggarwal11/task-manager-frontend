import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Send, CheckCircle2, AlertCircle, Calendar } from 'lucide-react';
import Layout from '../../components/Layout';
import Button from '../../components/Button';
import Input from '../../components/Input';
import AudioRecorder from '../../components/AudioRecorder';
import RecipientSelector from '../../components/RecipientSelector';
import api from '../../services/api';
import { getStoredUser, setStoredUser } from '../../utils/storage';
import { formatDueDate, getApiErrorMessage, getDateKey } from '../../utils/tasks';

const PRIORITY_CARDS = [
  { value: 'VERY_HIGH', label: 'VERY HIGH', classes: 'bg-red-600 text-white border-red-600', inactive: 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100' },
  { value: 'HIGH', label: 'HIGH', classes: 'bg-orange-500 text-white border-orange-500', inactive: 'border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100' },
  { value: 'MEDIUM', label: 'MEDIUM', classes: 'bg-yellow-300 text-neutral-900 border-yellow-400', inactive: 'border-yellow-300 bg-yellow-50 text-yellow-800 hover:bg-yellow-100' },
  { value: 'LOW', label: 'LOW', classes: 'bg-emerald-600 text-white border-emerald-600', inactive: 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100' },
];

const MdAssignTask = () => {
  const [user, setUser] = useState(getStoredUser);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [isLoadingMeta, setIsLoadingMeta] = useState(true);

  const [dateGiven, setDateGiven] = useState(() => getDateKey(new Date()));
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [targetType, setTargetType] = useState('EMPLOYEES');
  const [departmentId, setDepartmentId] = useState('');
  const [employeeIds, setEmployeeIds] = useState([]);
  const [dueDays, setDueDays] = useState('3');
  const [priority, setPriority] = useState('HIGH');

  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadMetadata = useCallback(async () => {
    setIsLoadingMeta(true);
    try {
      const [profileRes, deptRes, empRes] = await Promise.all([
        api.get('/profile'),
        api.get('/departments'),
        api.get('/org/directory'),
      ]);
      if (profileRes.data) {
        setUser(profileRes.data);
        setStoredUser(profileRes.data);
      }
      setDepartments(Array.isArray(deptRes.data) ? deptRes.data : []);
      setEmployees(Array.isArray(empRes.data) ? empRes.data : []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load departments and employees.'));
    } finally {
      setIsLoadingMeta(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadMetadata();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadMetadata]);

  const computedDueDate = useMemo(() => {
    const days = Number(dueDays);
    if (!dateGiven || Number.isNaN(days) || days < 0 || dueDays === '') return null;
    const base = new Date(`${dateGiven}T00:00:00`);
    base.setDate(base.getDate() + days);
    return getDateKey(base);
  }, [dateGiven, dueDays]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }
    if (targetType === 'DEPARTMENT' && !departmentId) {
      setError('Please select a department.');
      return;
    }
    if (targetType === 'EMPLOYEES' && employeeIds.length === 0) {
      setError('Please select at least one employee.');
      return;
    }

    setIsSending(true);
    try {
      const res = await api.post('/tasks/assign', {
        title: title.trim(),
        description: description.trim() || title.trim(),
        dateGiven: dateGiven || getDateKey(new Date()),
        dueDays: dueDays === '' ? null : Number(dueDays),
        priority,
        audioUrl: audioUrl || null,
        targetType,
        departmentId: targetType === 'DEPARTMENT' ? Number(departmentId) : null,
        employeeIds: targetType === 'EMPLOYEES' ? employeeIds : null,
      });

      const count = Array.isArray(res.data) ? res.data.length : 1;
      setSuccess(`Task assigned and sent to ${count} ${count === 1 ? 'employee' : 'employees'} successfully!`);
      setTitle('');
      setDescription('');
      setAudioUrl('');
      setEmployeeIds([]);
      setDepartmentId('');
      setDueDays('3');
      setDateGiven(getDateKey(new Date()));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to assign task.'));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Layout user={user}>
      <div className="mx-auto max-w-4xl space-y-5 p-3 pb-20 sm:p-6 lg:pb-6">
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
              New Task Assignment
            </h1>
            <p className="text-xs text-neutral-500 sm:text-sm">
              Assign a task by text or voice note to a department, selected employees, or everyone.
            </p>
          </div>
        </div>

        {success && (
          <div role="status" className="flex items-center gap-2 rounded-[14px] border border-[#1d5335]/20 bg-[#1d5335]/5 px-4 py-3 text-sm text-[#1d5335]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-center gap-2 rounded-[14px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-[20px] border border-neutral-200/80 bg-white p-5 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] sm:p-6"
        >
          {/* Date & Due Days */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Date"
              name="dateGiven"
              type="date"
              value={dateGiven}
              onChange={(e) => setDateGiven(e.target.value)}
              disabled={isSending}
              required
            />

            <div>
              <Input
                label="Due Days"
                name="dueDays"
                type="number"
                min="0"
                value={dueDays}
                onChange={(e) => setDueDays(e.target.value)}
                placeholder="Number of days to complete"
                disabled={isSending}
              />
              {computedDueDate && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#1d5335]">
                  <Calendar className="h-3.5 w-3.5" />
                  Auto Due Date: {formatDueDate(computedDueDate)}
                </p>
              )}
            </div>
          </div>

          {/* Task Details */}
          <Input
            label="Task Title"
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Brief task headline"
            disabled={isSending}
            required
          />

          <div>
            <label htmlFor="task-details" className="mb-2 block text-sm font-medium text-neutral-700">
              Task Details (Manual Writing)
            </label>
            <textarea
              id="task-details"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write complete instructions for the assignee(s)..."
              disabled={isSending}
              className="w-full resize-none rounded-[10px] border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10"
            />
          </div>

          {/* Audio Clip */}
          <div>
            <p className="mb-2 text-sm font-medium text-neutral-700">
              Audio Clip (Optional Voice Instruction)
            </p>
            <AudioRecorder value={audioUrl} onChange={setAudioUrl} disabled={isSending} />
          </div>

          {/* Assign To */}
          <div>
            <p className="mb-2 text-sm font-medium text-neutral-700">
              Assign To<span className="ml-0.5 text-[#d94343]">*</span>
            </p>
            {isLoadingMeta ? (
              <p className="text-xs text-neutral-500">Loading departments and employees...</p>
            ) : (
              <RecipientSelector
                departments={departments}
                employees={employees}
                targetType={targetType}
                onTargetTypeChange={setTargetType}
                departmentId={departmentId}
                onDepartmentChange={setDepartmentId}
                selectedEmployeeIds={employeeIds}
                onEmployeeIdsChange={setEmployeeIds}
                allowAll
                disabled={isSending}
              />
            )}
          </div>

          {/* Priority */}
          <div>
            <p className="mb-2 text-sm font-medium text-neutral-700">
              Priority<span className="ml-0.5 text-[#d94343]">*</span>
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {PRIORITY_CARDS.map((card) => {
                const selected = priority === card.value;
                return (
                  <button
                    key={card.value}
                    type="button"
                    disabled={isSending}
                    onClick={() => setPriority(card.value)}
                    className={`rounded-xl border-2 px-3 py-2.5 text-xs font-bold tracking-wide transition-all ${
                      selected ? `${card.classes} shadow-sm scale-[1.02]` : card.inactive
                    }`}
                  >
                    {card.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-neutral-100 pt-4">
            <Link
              to="/md"
              className="inline-flex h-11 items-center rounded-[10px] px-4 text-sm font-medium text-neutral-600 hover:bg-neutral-100"
            >
              Cancel
            </Link>
            <Button
              type="submit"
              icon={Send}
              isLoading={isSending}
              loadingText="Sending Task..."
              className="h-11 px-6"
            >
              SEND
            </Button>
          </div>
        </form>
      </div>
    </Layout>
  );
};

export default MdAssignTask;
