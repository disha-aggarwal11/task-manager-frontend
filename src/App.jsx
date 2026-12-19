import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import DashboardType from './pages/DashboardType';
import Organization from './pages/Organization';
import MdDashboard from './pages/md/MdDashboard';
import MdAssignTask from './pages/md/MdAssignTask';
import MdInProgress from './pages/md/MdInProgress';
import MdCompleted from './pages/md/MdCompleted';
import MdInformationGiven from './pages/md/MdInformationGiven';
import MdInterDept from './pages/md/MdInterDept';
import EmployeeDashboard from './pages/employee/EmployeeDashboard';
import EmployeePendingTasks from './pages/employee/EmployeePendingTasks';
import EmployeeAssignTask from './pages/employee/EmployeeAssignTask';
import EmployeeTaskProgress from './pages/employee/EmployeeTaskProgress';
import EmployeeJuniorsDashboard from './pages/employee/EmployeeJuniorsDashboard';
import EmployeeCompleted from './pages/employee/EmployeeCompleted';
import Dashboard from './pages/Dashboard';
import MyTasks from './pages/MyTasks';
import Calendar from './pages/Calendar';
import Projects from './pages/Projects';
import Reports from './pages/Reports';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import HelpCenter from './pages/HelpCenter';
import UpgradePlan from './pages/UpgradePlan';
import OAuthSuccess from './pages/OAuthSuccess';
import NotFound from './pages/NotFound';
import { getStoredUser } from './utils/storage';
import { isExecutiveRole } from './utils/roles';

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
        <Route path="/upgrade" element={<ProtectedRoute><UpgradePlan /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
