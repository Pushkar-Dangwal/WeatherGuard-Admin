import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

interface ProtectedRouteProps {
  requireAdmin?: boolean;
  requireApproved?: boolean;
  allowPending?: boolean;
}

export default function ProtectedRoute({
  requireAdmin = false,
  requireApproved = false,
  allowPending = false,
}: ProtectedRouteProps) {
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

  if (requireAdmin && user.role !== 'admin') {
    return <Navigate to="/pending" replace />;
  }

  if (requireApproved && user.status !== 'approved' && user.role !== 'admin') {
    if (allowPending && user.status === 'pending') {
      return <Outlet />;
    }
    return <Navigate to="/pending" replace />;
  }

  return <Outlet />;
}
