import type { User, UserRole } from '../types';
import StatusBadge from './StatusBadge';
import Avatar from './Avatar';

interface UserRowProps {
  user: User;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onChangeRole: (id: string, role: UserRole) => void;
  onDelete: (id: string) => void;
  onSendCurrentWeather: (id: string) => void;
  isApproving: boolean;
  isRejecting: boolean;
  isChangingRole: boolean;
  isDeleting: boolean;
  isSendingCurrentWeather: boolean;
}

export default function UserRow({
  user,
  onApprove,
  onReject,
  onChangeRole,
  onDelete,
  onSendCurrentWeather,
  isApproving,
  isRejecting,
  isChangingRole,
  isDeleting,
  isSendingCurrentWeather,
}: UserRowProps) {
  const canSendCurrentWeather =
    user.status === 'approved' && !!user.telegramChatId && !!user.location;

  return (
    <tr className="hover:bg-gray-50">
      <td className="px-4 py-4">
        <div className="flex items-center gap-3">
          <Avatar src={user.avatarUrl} name={user.name} size="md" />
          <div>
            <p className="font-medium text-gray-900">
              {user.name}
            </p>
            <p className="text-sm text-gray-500">
              {user.email}
            </p>
          </div>
        </div>
      </td>
      <td className="px-4 py-4 text-sm text-gray-600">
        <div className="capitalize">{user.provider}</div>
        <select
          value={user.role}
          onChange={(e) => onChangeRole(user._id, e.target.value as UserRole)}
          disabled={isChangingRole}
          className="mt-1 w-24 rounded border border-gray-300 bg-white px-2 py-1 text-xs focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>
      </td>
      <td className="px-4 py-4 text-sm text-gray-600">
        {user.location?.city ?? '-'}
      </td>
      <td className="px-4 py-4">
        <StatusBadge status={user.status} />
      </td>
      <td className="px-4 py-4 text-sm text-gray-600">
        {user.telegramChatId ? (
          <span className="inline-flex items-center gap-1 text-green-700">
            <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
            </svg>
            Linked
          </span>
        ) : (
          <span className="text-gray-400">Not linked</span>
        )}
      </td>
      <td className="px-4 py-4">
        <div className="flex flex-wrap gap-2">
          {user.status === 'pending' && (
            <>
              <button
                type="button"
                onClick={() => onApprove(user._id)}
                disabled={isApproving}
                className="rounded-md bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => onReject(user._id)}
                disabled={isRejecting}
                className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                Reject
              </button>
            </>
          )}

          {user.status === 'approved' && (
            <button
              type="button"
              onClick={() => onSendCurrentWeather(user._id)}
              disabled={!canSendCurrentWeather || isSendingCurrentWeather}
              title={
                canSendCurrentWeather
                  ? 'Send current weather now'
                  : 'User needs approval, Telegram, and location'
              }
              className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSendingCurrentWeather ? 'Sending...' : 'Send Weather'}
            </button>
          )}

          <button
            type="button"
            onClick={() => onDelete(user._id)}
            disabled={isDeleting}
            className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </td>
    </tr>
  );
}
