import React, { useMemo, useState } from 'react';
import { useVoipStore } from '../../hooks/useVoipStore';
import { ConnectionResult } from '../../types/teamspeak';
import { computeSessionDurationMinutes, formatDurationSeconds } from '../../utils/databaseEngine';
import { ModalBackdrop } from './ModalBackdrop';

export const SessionHistoryModal: React.FC<{
  serverId?: number;
  onClose: () => void;
}> = ({ serverId, onClose }) => {
  const { db } = useVoipStore();

  const [filterServer, setFilterServer] = useState<string>(serverId ? String(serverId) : 'ALL');
  const [filterClient, setFilterClient] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<ConnectionResult | 'ALL'>('ALL');
  const [filterDate, setFilterDate] = useState<string>('');

  const filtered = useMemo(() => {
    return db.client_session
      .filter((s) => (filterServer === 'ALL' ? true : s.server_id === Number(filterServer)))
      .filter((s) => (filterClient === 'ALL' ? true : s.client_id === Number(filterClient)))
      .filter((s) => (filterStatus === 'ALL' ? true : s.connection_result === filterStatus))
      .filter((s) => (!filterDate ? true : s.connect_time.startsWith(filterDate)))
      .sort((a, b) => b.connect_time.localeCompare(a.connect_time));
  }, [db.client_session, filterServer, filterClient, filterStatus, filterDate]);

  return (
    <ModalBackdrop
      title="Connection & Session History"
      subtitle={`client_session table · Showing ${filtered.length} of ${db.client_session.length} recorded sessions`}
      maxWidth="max-w-5xl"
      onClose={onClose}
    >
      <div className="p-5 space-y-4">
        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <select
            value={filterServer}
            onChange={(e) => setFilterServer(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
          >
            <option value="ALL">All Servers</option>
            {db.virtual_server.map((s) => (
              <option key={s.server_id} value={s.server_id}>
                {s.server_name}
              </option>
            ))}
          </select>

          <select
            value={filterClient}
            onChange={(e) => setFilterClient(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
          >
            <option value="ALL">All Clients</option>
            {db.client.map((c) => (
              <option key={c.client_id} value={c.client_id}>
                {c.nickname} (#{c.client_id})
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as ConnectionResult | 'ALL')}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
          >
            <option value="ALL">All Results</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="REJECTED_BAN">REJECTED_BAN</option>
            <option value="REJECTED_FULL">REJECTED_FULL</option>
            <option value="WRONG_PASSWORD">WRONG_PASSWORD</option>
          </select>

          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-mono-data rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
          />
        </div>

        {/* Sessions Table */}
        <div className="rounded-xl border border-[var(--ts-border)] overflow-x-auto max-h-[55vh]">
          <table className="w-full text-xs text-left">
            <thead className="bg-[var(--ts-bg-sidebar)] text-[11px] text-[var(--ts-text-secondary)] sticky top-0">
              <tr>
                <th className="px-3 py-2 font-medium">ID</th>
                <th className="px-3 py-2 font-medium">Client</th>
                <th className="px-3 py-2 font-medium">Server</th>
                <th className="px-3 py-2 font-medium">Connect Time</th>
                <th className="px-3 py-2 font-medium">Disconnect Time</th>
                <th className="px-3 py-2 font-medium">Result</th>
                <th className="px-3 py-2 font-medium">Reason</th>
                <th className="px-3 py-2 font-medium">IP Address</th>
                <th className="px-3 py-2 font-medium text-right">Duration</th>
                <th className="px-3 py-2 font-medium text-right">Voice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ts-border)]">
              {filtered.map((ses) => {
                const cl = db.client.find((c) => c.client_id === ses.client_id);
                const srv = db.virtual_server.find((s) => s.server_id === ses.server_id);
                const durMin = computeSessionDurationMinutes(ses);
                const resColor =
                  ses.connection_result === 'SUCCESS'
                    ? 'text-[#38C77B]'
                    : ses.connection_result === 'REJECTED_BAN'
                    ? 'text-[#E45B65]'
                    : 'text-[#F5B942]';

                return (
                  <tr key={ses.session_id} className="hover:bg-[var(--ts-hover)]">
                    <td className="px-3 py-2 font-mono-data text-[var(--ts-text-secondary)]">
                      #{ses.session_id}
                    </td>
                    <td className="px-3 py-2 font-medium text-[var(--ts-text-primary)]">
                      {cl?.nickname ?? `#${ses.client_id}`}
                    </td>
                    <td className="px-3 py-2 text-[var(--ts-text-secondary)]">
                      {srv?.server_name ?? `#${ses.server_id}`}
                    </td>
                    <td className="px-3 py-2 font-mono-data text-[11px] text-[var(--ts-text-secondary)]">
                      {ses.connect_time}
                    </td>
                    <td className="px-3 py-2 font-mono-data text-[11px] text-[var(--ts-text-secondary)]">
                      {ses.disconnect_time ?? <span className="text-[#38C77B]">ACTIVE</span>}
                    </td>
                    <td className={`px-3 py-2 font-mono-data font-medium ${resColor}`}>
                      {ses.connection_result}
                    </td>
                    <td className="px-3 py-2 font-mono-data text-[11px] text-[var(--ts-text-secondary)]">
                      {ses.disconnect_reason ?? '—'}
                    </td>
                    <td className="px-3 py-2 font-mono-data text-[11px] text-[var(--ts-text-secondary)]">
                      {ses.ip_address ?? '—'}
                    </td>
                    <td className="px-3 py-2 text-right font-mono-data text-[var(--ts-text-primary)]">
                      {durMin !== null ? `${durMin}m` : 'Live'}
                    </td>
                    <td className="px-3 py-2 text-right font-mono-data text-[var(--ts-text-secondary)]">
                      {formatDurationSeconds(ses.voice_seconds)}
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-[var(--ts-text-secondary)]">
                    No connection sessions match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </ModalBackdrop>
  );
};
