import { useAuth } from '../../hooks/useAuth';
import { useCurrentWeather } from '../../hooks/useUsers';

const BOT_USERNAME = import.meta.env.VITE_TELEGRAM_BOT_USERNAME ?? 'YourBot';
const DAILY_ALERT_TIME =
  import.meta.env.VITE_DAILY_ALERT_TIME_LABEL ?? '7:00 AM';

export default function DashboardHome() {
  const { user, refetch: refetchUser } = useAuth();
  const weather = useCurrentWeather();

  const telegramLink = user
    ? `https://t.me/${BOT_USERNAME}?start=${user._id}`
    : '';

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-blue-600">
              Account Status: Approved
            </p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900">
              Welcome back, {user?.name}
            </h1>
            <p className="mt-2 text-gray-600">
              Receiving weather alerts for{' '}
              {user?.location?.city ?? 'your location'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              void weather.refetch();
              void refetchUser();
            }}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Refresh Data
          </button>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-500">
                Current Weather
              </p>
              <h2 className="mt-1 text-xl font-semibold text-gray-900">
                {weather.data?.city ?? user?.location?.city ?? 'Loading...'}
              </h2>
            </div>
            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
              Live
            </span>
          </div>

          {weather.isLoading && (
            <p className="mt-6 text-gray-500">
              Loading weather data...
            </p>
          )}
          {weather.error && (
            <div className="mt-6">
              <p className="text-red-600">
                Unable to fetch weather data at this time.
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {weather.error instanceof Error ? weather.error.message : 'Please try again later'}
              </p>
            </div>
          )}
          {weather.data && (
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-500">
                  Temperature
                </p>
                <p className="mt-2 text-3xl font-bold text-gray-900">
                  {weather.data.temperature}°C
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-500">
                  Condition
                </p>
                <p className="mt-2 text-lg font-semibold text-gray-900">
                  {weather.data.condition}
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-500">
                  Wind Speed
                </p>
                <p className="mt-2 text-3xl font-bold text-gray-900">
                  {weather.data.windSpeed} m/s
                </p>
              </div>
            </div>
          )}
          {!weather.isLoading && !weather.error && !weather.data && (
            <p className="mt-6 text-gray-500">
              No weather data available. Please set your location.
            </p>
          )}
        </div>

        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">
            Telegram Connection
          </p>
          <h2 className="mt-1 text-xl font-semibold text-gray-900">
            {user?.telegramChatId ? 'Connected' : 'Not Connected'}
          </h2>
          <p className="mt-3 text-sm text-gray-600">
            Daily alerts sent at {DAILY_ALERT_TIME}
          </p>
          {!user?.telegramChatId && (
            <a
              href={telegramLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Connect Telegram
            </a>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Email Address</p>
          <p className="mt-2 break-words font-medium text-gray-900">
            {user?.email}
          </p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">
            Alert Location
          </p>
          <p className="mt-2 font-medium text-gray-900">
            {user?.location?.city ?? 'Not configured'}
          </p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Account Status</p>
          <p className="mt-2 font-medium capitalize text-green-600">
            {user?.status}
          </p>
        </div>
      </div>
    </div>
  );
}
