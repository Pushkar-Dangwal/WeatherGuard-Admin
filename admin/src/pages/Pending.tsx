import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Pending() {
  const { user, logout, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (user?.role === 'admin' || user?.status === 'approved') {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
      <div className="w-full max-w-md rounded-xl bg-white p-8 text-center shadow-lg">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-yellow-100 text-3xl text-yellow-600">
          ⏳
        </div>
        <h1 className="mb-3 text-2xl font-bold text-gray-900">
          Pending Approval
        </h1>
        <p className="mb-4 text-gray-600">
          Hi {user?.name}, your access request is under review.
        </p>
        {user?.location && (
          <div className="mb-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
            <p className="text-sm font-medium text-gray-700">
              {user.location.city}
            </p>
            <p className="text-xs text-gray-500">
              {user.location.lat.toFixed(4)}, {user.location.lon.toFixed(4)}
            </p>
          </div>
        )}
        <p className="mb-6 text-sm text-gray-500">
          You'll receive a notification once an admin approves your request.
        </p>
        <button
          type="button"
          onClick={() => void logout()}
          className="text-sm text-blue-600 hover:text-blue-700 hover:underline"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
