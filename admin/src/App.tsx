import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import Login from './pages/Login';
import RequestAccess from './pages/RequestAccess';
import Pending from './pages/Pending';
import Dashboard from './pages/dashboard/Dashboard';
import DashboardHome from './pages/dashboard/DashboardHome';
import Users from './pages/dashboard/Users';
import AlertLogs from './pages/dashboard/AlertLogs';

function RootRedirect() {
  const { user, isLoading, isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.status === 'rejected') {
    return <Navigate to="/login?error=rejected" replace />;
  }

  if (user.role === 'admin') {
    return <Navigate to="/dashboard/users" replace />;
  }

  if (user.status === 'approved') {
    return <Navigate to="/dashboard" replace />;
  }

  if (!user.location) {
    return <Navigate to="/request-access" replace />;
  }

  return <Navigate to="/pending" replace />;
}

function ApprovedRoute() {
  const { user } = useAuth();

  if (user?.role === 'admin') {
    return <Navigate to="/dashboard/users" replace />;
  }

  if (user?.status !== 'approved') {
    return <Navigate to="/pending" replace />;
  }

  return <DashboardHome />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/request-access" element={<RequestAccess />} />
        <Route path="/pending" element={<Pending />} />

        <Route path="/dashboard" element={<Dashboard />}>
          <Route index element={<ApprovedRoute />} />
          <Route element={<AdminRoute />}>
            <Route path="users" element={<Users />} />
            <Route path="logs" element={<AlertLogs />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
