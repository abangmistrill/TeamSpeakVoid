import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useVoipStore } from '../../hooks/useVoipStore';
import { ModalBackdrop } from './ModalBackdrop';

export const ServerModal: React.FC<{
  mode: 'create' | 'edit';
  serverId?: number;
  onClose: () => void;
}> = ({ mode, serverId, onClose }) => {
  const { db, serverMeta, createServer, updateServer, setSelectedServerId, setActiveViewMode } =
    useVoipStore();

  const existing =
    mode === 'edit' && serverId
      ? db.virtual_server.find((s) => s.server_id === serverId)
      : undefined;
  const meta = existing ? serverMeta[existing.server_id] : undefined;

  const suggestedPort =
    db.virtual_server.reduce((max, s) => Math.max(max, s.server_port), 9986) + 1;

  const [serverName, setServerName] = useState(existing?.server_name ?? '');
  const [address, setAddress] = useState(meta?.address ?? 'localhost');
  const [port, setPort] = useState(String(existing?.server_port ?? suggestedPort));
  const [maxClients, setMaxClients] = useState(String(existing?.max_clients ?? 32));
  const [password, setPassword] = useState(existing?.server_password ?? '');
  const [description, setDescription] = useState(meta?.description ?? '');
  const [isFavorite, setIsFavorite] = useState(meta?.is_favorite ?? false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const numPort = Number(port);
    const numMax = Number(maxClients);

    if (mode === 'create') {
      const res = createServer({
        server_name: serverName,
        server_port: numPort,
        max_clients: numMax,
        server_password: password || null,
        address,
        description,
        is_favorite: isFavorite,
      });
      if (!res.ok) {
        setError(res.error ?? 'Failed to create virtual server.');
        return;
      }
      if (res.server) {
        setSelectedServerId(res.server.server_id);
        setActiveViewMode('server');
      }
      onClose();
    } else if (existing) {
      const res = updateServer(existing.server_id, {
        server_name: serverName,
        server_port: numPort,
        max_clients: numMax,
        server_password: password.trim() || null,
        address,
        description,
        is_favorite: isFavorite,
      });
      if (!res.ok) {
        setError(res.error ?? 'Failed to update virtual server.');
        return;
      }
      onClose();
    }
  };

  return (
    <ModalBackdrop
      title={mode === 'create' ? 'Create Virtual Server' : `Edit Server: ${existing?.server_name}`}
      subtitle="virtual_server table configuration"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
            Server Name
          </label>
          <input
            type="text"
            value={serverName}
            onChange={(e) => setServerName(e.target.value)}
            placeholder="e.g., Informatics Lab Server"
            className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 space-y-1">
            <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
              Host Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
              Server Port
            </label>
            <input
              type="number"
              value={port}
              onChange={(e) => setPort(e.target.value)}
              min={1024}
              max={65535}
              className="w-full px-3 py-2 text-xs font-mono-data rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
              Maximum Clients
            </label>
            <input
              type="number"
              value={maxClients}
              onChange={(e) => setMaxClients(e.target.value)}
              min={1}
              max={512}
              className="w-full px-3 py-2 text-xs font-mono-data rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
              Server Password (optional)
            </label>
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="None"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional summary shown on Home Screen"
            className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-[var(--ts-text-secondary)] cursor-pointer">
          <input
            type="checkbox"
            checked={isFavorite}
            onChange={(e) => setIsFavorite(e.target.checked)}
          />
          <span>Pin to Favorites in Server Rail</span>
        </label>

        {error && (
          <div className="p-2.5 rounded-lg border border-[#E45B65]/40 bg-[#E45B65]/10 text-xs text-[#E45B65] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="pt-2 border-t border-[var(--ts-border)] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[var(--ts-border)] text-xs font-medium text-[var(--ts-text-secondary)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#4C8DFF] hover:bg-[#3A7DF0] text-white text-xs font-semibold cursor-pointer"
          >
            {mode === 'create' ? 'Create Server' : 'Save Changes'}
          </button>
        </div>
      </form>
    </ModalBackdrop>
  );
};
