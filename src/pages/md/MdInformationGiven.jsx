import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Send, CheckCircle2, AlertCircle, Calendar, Megaphone } from 'lucide-react';
import Layout from '../../components/Layout';
import Button from '../../components/Button';
import Input from '../../components/Input';
import AudioRecorder from '../../components/AudioRecorder';
import RecipientSelector from '../../components/RecipientSelector';
import api from '../../services/api';
import { getStoredUser, setStoredUser } from '../../utils/storage';
import { getApiErrorMessage, getDateKey } from '../../utils/tasks';

const MdInformationGiven = () => {
  const [user, setUser] = useState(getStoredUser);
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [isLoadingMeta, setIsLoadingMeta] = useState(true);

  const [date, setDate] = useState(() => getDateKey(new Date()));
  const [informationDetails, setInformationDetails] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [targetType, setTargetType] = useState('EMPLOYEES');
  const [departmentId, setDepartmentId] = useState('');
  const [employeeIds, setEmployeeIds] = useState([]);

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
    const timer = window.setTimeout(() => loadMetadata(), 0);
    return () => window.clearTimeout(timer);
  }, [loadMetadata]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!informationDetails.trim()) {
      setError('Information details are required.');
      return;
    }
    if (targetType === 'DEPARTMENT' && !departmentId) {
      setError('Please select a department.');
      return;
    }
    if (targetType === 'EMPLOYEES' && employeeIds.length === 0) {
      setError('Please select at least one recipient.');
      return;
    }

    setIsSending(true);
    try {
      const res = await api.post('/information/broadcast', {
        date: date || getDateKey(new Date()),
        informationDetails: informationDetails.trim(),
        audioUrl: audioUrl || null,
        targetType,
        departmentId: targetType === 'DEPARTMENT' ? Number(departmentId) : null,
        employeeIds: targetType === 'EMPLOYEES' ? employeeIds : null,
      });

      const count = Array.isArray(res.data) ? res.data.length : 1;
      setSuccess(`Information sent to ${count} ${count === 1 ? 'recipient' : 'recipients'} successfully!`);
      setInformationDetails('');
      setAudioUrl('');
      setEmployeeIds([]);
      setDepartmentId('');
      setDate(getDateKey(new Date()));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to send information.'));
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
            <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">Information Given</h1>
            <p className="text-xs text-neutral-500 sm:text-sm">
              Broadcast any type of information to a person, department, or the entire organization.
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
          {/* Date */}
          <Input
            label="Date"
            name="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            disabled={isSending}
            required
          />

          {/* Information Details */}
          <div>
            <label htmlFor="info-details" className="mb-2 block text-sm font-medium text-neutral-700">
              Information Details<span className="ml-0.5 text-[#d94343]">*</span>
            </label>
            <textarea
              id="info-details"
              rows={5}
              value={informationDetails}
              onChange={(e) => setInformationDetails(e.target.value)}
              placeholder="Write the information you want to circulate..."
              disabled={isSending}
              required
              className="w-full resize-none rounded-[10px] border border-neutral-200 bg-white px-3.5 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#1d5335] focus:outline-none focus:ring-4 focus:ring-[#1d5335]/10"
            />
          </div>

          {/* Audio Clip */}
          <div>
            <p className="mb-2 text-sm font-medium text-neutral-700">
              Audio Clip (Optional)
            </p>
            <AudioRecorder value={audioUrl} onChange={setAudioUrl} disabled={isSending} />
          </div>

          {/* Given To */}
          <div>
            <p className="mb-2 text-sm font-medium text-neutral-700">
              Given To<span className="ml-0.5 text-[#d94343]">*</span>
            </p>
            {isLoadingMeta ? (
              <p className="text-xs text-neutral-500">Loading recipients...</p>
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
              loadingText="Sending..."
              className="h-11 px-6"
            >
              SENT
            </Button>
          </div>
        </form>
      </div>
    </Layout>
  );
};

export default MdInformationGiven;
