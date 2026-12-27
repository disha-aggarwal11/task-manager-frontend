import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { getStoredUser } from './utils/storage';
import { isExecutiveRole } from './utils/roles';

const Login = lazy(() => import('./pages/Login'));
const SignUp = lazy(() => import('./pages/SignUp'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const DashboardType = lazy(() => import('./pages/DashboardType'));
const Organization = lazy(() => import('./pages/Organization'));
const MdDashboard = lazy(() => import('./pages/md/MdDashboard'));
const MdAssignTask = lazy(() => import('./pages/md/MdAssignTask'));
const MdInProgress = lazy(() => import('./pages/md/MdInProgress'));
const MdCompleted = lazy(() => import('./pages/md/MdCompleted'));
const MdInformationGiven = lazy(() => import('./pages/md/MdInformationGiven'));
const MdInterDept = lazy(() => import('./pages/md/MdInterDept'));
const EmployeeDashboard = lazy(() => import('./pages/employee/EmployeeDashboard'));
const EmployeePendingTasks = lazy(() => import('./pages/employee/EmployeePendingTasks'));
const EmployeeAssignTask = lazy(() => import('./pages/employee/EmployeeAssignTask'));
const EmployeeTaskProgress = lazy(() => import('./pages/employee/EmployeeTaskProgress'));
const EmployeeJuniorsDashboard = lazy(() => import('./pages/employee/EmployeeJuniorsDashboard'));
const EmployeeCompleted = lazy(() => import('./pages/employee/EmployeeCompleted'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const MyTasks = lazy(() => import('./pages/MyTasks'));
const Calendar = lazy(() => import('./pages/Calendar'));
const Projects = lazy(() => import('./pages/Projects'));
const Reports = lazy(() => import('./pages/Reports'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Profile = lazy(() => import('./pages/Profile'));
const HelpCenter = lazy(() => import('./pages/HelpCenter'));
const OAuthSuccess = lazy(() => import('./pages/OAuthSuccess'));
const NotFound = lazy(() => import('./pages/NotFound'));

const RouteLoader = () => (
  <div className="flex min-h-screen items-center justify-center bg-[#fafafa]">
    <div className="flex flex-col items-center gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#1d5335]/20 border-t-[#1d5335]" />
      <p className="text-xs font-medium text-neutral-500">Loading...</p>
    </div>
  </div>
);

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const MdRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  const user = getStoredUser();
  if (!isExecutiveRole(user?.role)) {
    return <Navigate to="/dashboard-type" replace />;
  }
  return children;
};

const PublicRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (token) {
    return <Navigate to="/dashboard-type" replace />;
  }
  return children;
};

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard-type" replace />} />
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/signup" element={<PublicRoute><SignUp /></PublicRoute>} />
          <Route path="/oauth-success" element={<OAuthSuccess />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />

          {/* Workspace Selection & Organization */}
          <Route path="/dashboard-type" element={<ProtectedRoute><DashboardType /></ProtectedRoute>} />
          <Route path="/organization" element={<ProtectedRoute><Organization /></ProtectedRoute>} />

          {/* MD Dashboard Routes */}
          <Route path="/md" element={<MdRoute><MdDashboard /></MdRoute>} />
          <Route path="/md/assign" element={<MdRoute><MdAssignTask /></MdRoute>} />
          <Route path="/md/in-progress" element={<MdRoute><MdInProgress /></MdRoute>} />
          <Route path="/md/completed" element={<MdRoute><MdCompleted /></MdRoute>} />
          <Route path="/md/information" element={<MdRoute><MdInformationGiven /></MdRoute>} />
          <Route path="/md/inter-dept" element={<MdRoute><MdInterDept /></MdRoute>} />

          {/* Employee Dashboard Routes */}
          <Route path="/employee" element={<ProtectedRoute><EmployeeDashboard /></ProtectedRoute>} />
          <Route path="/employee/pending" element={<ProtectedRoute><EmployeePendingTasks /></ProtectedRoute>} />
          <Route path="/employee/assign" element={<ProtectedRoute><EmployeeAssignTask /></ProtectedRoute>} />
          <Route path="/employee/task-progress" element={<ProtectedRoute><EmployeeTaskProgress /></ProtectedRoute>} />
          <Route path="/employee/juniors" element={<ProtectedRoute><EmployeeJuniorsDashboard /></ProtectedRoute>} />
          <Route path="/employee/completed" element={<ProtectedRoute><EmployeeCompleted /></ProtectedRoute>} />

          {/* Personal Workspace Routes */}
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/tasks" element={<ProtectedRoute><MyTasks /></ProtectedRoute>} />
          <Route path="/calendar" element={<ProtectedRoute><Calendar /></ProtectedRoute>} />
          <Route path="/projects" element={<ProtectedRoute><Projects /></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/help" element={<ProtectedRoute><HelpCenter /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
