import React, { useMemo, useState } from 'react';
import { AlertCircle, Plus, Search, ShieldBan, Trash2 } from 'lucide-react';
import { useVoipStore } from '../../hooks/useVoipStore';
import { ModalBackdrop } from './ModalBackdrop';

export const BanListModal: React.FC<{ serverId: number; onClose: () => void }> = ({
  serverId,
  onClose,
}) => {
  const { db, addBanRule, removeBanRule, setActiveModal } = useVoipStore();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'UID' | 'IP'>('ALL');
  const [uid, setUid] = useState('');
  const [ip, setIp] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const server = db.virtual_server.find((s) => s.server_id === serverId);

  const bans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.ban_rule
      .filter((b) => b.server_id === serverId)
      .filter((b) => {
        if (typeFilter === 'UID') return Boolean(b.client_unique_id);
        if (typeFilter === 'IP') return Boolean(b.ip_address);
        return true;
      })
      .filter((b) => {
        if (!q) return true;
        return (
          (b.client_unique_id ?? '').toLowerCase().includes(q) ||
          (b.ip_address ?? '').toLowerCase().includes(q) ||
          b.reason.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.banned_at.localeCompare(a.banned_at));
  }, [db.ban_rule, serverId, search, typeFilter]);

  const handleAddBan = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = addBanRule(serverId, {
      client_unique_id: uid || null,
      ip_address: ip || null,
      reason,
    });
    if (!res.ok) {
      setError(res.error ?? 'Failed to add ban rule.');
      return;
    }
    setUid('');
    setIp('');
    setReason('');
  };

  return (
    <ModalBackdrop
      title={`Ban List — ${server?.server_name ?? 'Server'}`}
      subtitle="ban_rule table · Enforced during VirtualServer.authenticateClient (Q-TS-05)"
      maxWidth="max-w-3xl"
      onClose={onClose}
    >
      <div className="p-5 space-y-4">
        {/* Add Ban Form */}
        <form
          onSubmit={handleAddBan}
          className="p-3.5 rounded-xl border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] space-y-3"
        >
          <div className="text-xs font-semibold text-[var(--ts-text-primary)] flex items-center gap-2">
            <ShieldBan className="w-3.5 h-3.5 text-[#E45B65]" />
            <span>Add Ban Rule</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={uid}
              onChange={(e) => setUid(e.target.value)}
              placeholder="Client Unique ID (optional)"
              className="px-2.5 py-1.5 text-xs font-mono-data rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
            />
            <input
              type="text"
              value={ip}
              onChange={(e) => setIp(e.target.value)}
              placeholder="IP Address (optional)"
              className="px-2.5 py-1.5 text-xs font-mono-data rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
            />
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ban reason (required)"
              className="px-2.5 py-1.5 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
            />
          </div>
          {error && (
            <div className="text-xs text-[#E45B65] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{error}</span>
            </div>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-[#E45B65] hover:bg-[#D14953] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Ban</span>
            </button>
          </div>
        </form>

        {/* Search & Filter */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(['ALL', 'UID', 'IP'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                  typeFilter === t
                    ? 'bg-[#4C8DFF] text-white'
                    : 'bg-[var(--ts-bg-panel)] text-[var(--ts-text-secondary)]'
                }`}
              >
                {t === 'ALL' ? 'All Rules' : t === 'UID' ? 'Has Unique ID' : 'Has IP'}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--ts-text-secondary)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search UID, IP, reason..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)] w-52"
            />
          </div>
        </div>

        {/* Ban Table */}
        <div className="rounded-xl border border-[var(--ts-border)] overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-[var(--ts-bg-sidebar)] text-[11px] text-[var(--ts-text-secondary)]">
              <tr>
                <th className="px-3 py-2 font-medium">Unique ID</th>
                <th className="px-3 py-2 font-medium">IP Address</th>
                <th className="px-3 py-2 font-medium">Reason</th>
                <th className="px-3 py-2 font-medium">Type</th>
                <th className="px-3 py-2 font-medium">Date</th>
                <th className="px-3 py-2 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ts-border)]">
              {bans.map((b) => {
                const banType =
                  b.client_unique_id && b.ip_address
                    ? 'UID + IP'
                    : b.client_unique_id
                    ? 'Unique ID'
                    : 'IP Address';
                return (
                  <tr key={b.ban_id} className="hover:bg-[var(--ts-hover)]">
                    <td className="px-3 py-2 font-mono-data text-[var(--ts-text-primary)]">
                      {b.client_unique_id || '—'}
                    </td>
                    <td className="px-3 py-2 font-mono-data text-[var(--ts-text-secondary)]">
                      {b.ip_address || '—'}
                    </td>
                    <td className="px-3 py-2 text-[var(--ts-text-primary)]">{b.reason}</td>
                    <td className="px-3 py-2 text-[var(--ts-text-secondary)]">{banType}</td>
                    <td className="px-3 py-2 font-mono-data text-[11px] text-[var(--ts-text-secondary)]">
                      {b.banned_at.slice(0, 16)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveModal({
                            type: 'confirm',
                            title: 'Remove Ban Rule',
                            message: `Lift ban for ${b.client_unique_id || b.ip_address}?`,
                            confirmLabel: 'Remove Ban',
                            onConfirm: () => {
                              removeBanRule(b.ban_id);
                              setActiveModal({ type: 'bans', serverId });
                            },
                          })
                        }
                        className="p-1 rounded hover:bg-[#E45B65]/15 text-[#E45B65] cursor-pointer"
                        title="Remove ban"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {bans.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--ts-text-secondary)]">
                    No ban rules matching filters.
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
