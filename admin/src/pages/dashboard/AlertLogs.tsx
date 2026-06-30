import { useState } from 'react';
import { useAlertLogs } from '../../hooks/useUsers';

export default function AlertLogs() {
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useAlertLogs(page, 20);

  const totalPages = data ? Math.ceil(data.total / data.limit) : 1;

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <h1 className="text-xl font-semibold text-gray-900">
          Alert Logs
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          View history of all weather alerts and notifications sent
        </p>
      </div>

      {isLoading && <p className="text-gray-500">Loading alert logs...</p>}
      {error && <p className="text-red-600">Failed to load alert logs.</p>}

      {data && (
        <>
          <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-700">
                      Sent At
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-700">
                      Alert Type
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-700">
                      Status
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-700">
                      Chat ID
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-700">
                      Message Details
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {data.data.map((log) => (
                    <tr
                      key={log._id}
                      className="hover:bg-gray-50"
                    >
                      <td className="px-4 py-4 text-sm text-gray-600">
                        {new Date(log.sentAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-4 text-sm capitalize text-gray-900">
                        {log.alertType.replaceAll('_', ' ')}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            log.status === 'sent'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">
                        {log.telegramChatId}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">
                        {(log.payload.message as string | undefined) ??
                          `${log.payload.condition ?? ''} ${
                            log.payload.temperature ?? ''
                          }°C`.trim()}
                        {log.errorMessage && (
                          <span className="block text-red-600">
                            {log.errorMessage}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {data.data.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-gray-500"
                      >
                        No alert logs found.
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
                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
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
                className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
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
