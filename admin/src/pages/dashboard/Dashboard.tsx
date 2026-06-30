import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Avatar from '../../components/Avatar';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = user?.role === 'admin';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const linkClass = (path: string) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      location.pathname === path
        ? 'bg-blue-600 text-white'
        : 'text-gray-700 hover:bg-gray-100'
    }`;

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-8">
              <Link
                to="/dashboard"
                className="text-xl font-semibold text-gray-900"
              >
                WeatherGuard
              </Link>
              {isAdmin && (
                <div className="flex gap-2">
                  <Link to="/dashboard/users" className={linkClass('/dashboard/users')}>
                    Users
                  </Link>
                  <Link to="/dashboard/logs" className={linkClass('/dashboard/logs')}>
                    Alert Logs
                  </Link>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <Avatar src={user?.avatarUrl} name={user?.name ?? 'User'} size="md" />
              <span className="hidden text-sm text-gray-700 sm:inline">
                {user?.name}
              </span>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
