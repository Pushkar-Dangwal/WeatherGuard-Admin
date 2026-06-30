import { useState } from 'react';
import {
  useApproveUser,
  useDeleteUser,
  useRejectUser,
  useSendCurrentWeather,
  useUpdateUserRole,
  useUsers,
} from '../../hooks/useUsers';
import UserRow from '../../components/UserRow';
import type { UserRole, UserStatus } from '../../types';

export default function Users() {
  const [statusFilter, setStatusFilter] = useState<UserStatus | ''>('pending');
  const [page, setPage] = useState(1);

  const { data, isLoading, error } = useUsers({
    status: statusFilter || undefined,
    page,
    limit: 20,
  });

  const approveUser = useApproveUser();
  const rejectUser = useRejectUser();
  const updateRole = useUpdateUserRole();
  const deleteUser = useDeleteUser();
  const sendCurrentWeather = useSendCurrentWeather();

  const totalPages = data ? Math.ceil(data.total / data.limit) : 1;
  const approvedCount =
    data?.data.filter((user) => user.status === 'approved').length ?? 0;
  const telegramCount =
    data?.data.filter((user) => !!user.telegramChatId).length ?? 0;

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this user permanently?')) {
      void deleteUser.mutateAsync(id);
    }
  };

  const handleRoleChange = (id: string, role: UserRole) => {
    void updateRole.mutateAsync({ userId: id, role });
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-gray-600">Total Users</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {data?.total ?? 0}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            in current filter
          </p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-gray-600">
            Approved Users
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {approvedCount}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            on this page
          </p>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-gray-600">
            Connected to Telegram
          </p>
          <p className="mt-2 text-3xl font-bold text-blue-600">
            {telegramCount}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            on this page
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">
              User Management
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Review and manage user access requests
            </p>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as UserStatus | '');
              setPage(1);
            }}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {isLoading && <p className="text-gray-500">Loading users...</p>}
      {error && <p className="text-red-600">Failed to load users.</p>}

      {data && (
        <>
          <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-700">
                      User
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-700">
                      Provider / Role
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-700">
                      Location
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-700">
                      Status
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-700">
                      Telegram
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-700">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {data.data.map((user) => (
                    <UserRow
                      key={user._id}
                      user={user}
                      onApprove={(id) => void approveUser.mutateAsync(id)}
                      onReject={(id) => void rejectUser.mutateAsync(id)}
                      onChangeRole={handleRoleChange}
                      onDelete={handleDelete}
                      onSendCurrentWeather={(id) =>
                        void sendCurrentWeather.mutateAsync(id)
                      }
                      isApproving={approveUser.isPending}
                      isRejecting={rejectUser.isPending}
                      isChangingRole={
                        updateRole.isPending &&
                        updateRole.variables?.userId === user._id
                      }
                      isDeleting={
                        deleteUser.isPending &&
                        deleteUser.variables === user._id
                      }
                      isSendingCurrentWeather={
                        sendCurrentWeather.isPending &&
                        sendCurrentWeather.variables === user._id
                      }
                    />
                  ))}
                  {data.data.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-gray-500"
                      >
                        No users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 py-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
