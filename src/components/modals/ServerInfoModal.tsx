import React from 'react';
import { Server, Shield, Users } from 'lucide-react';
import { useVoipStore } from '../../hooks/useVoipStore';
import { getServerOnlineClients } from '../../utils/databaseEngine';
import { ModalBackdrop } from './ModalBackdrop';

export const ServerInfoModal: React.FC<{ serverId: number; onClose: () => void }> = ({
  serverId,
  onClose,
}) => {
  const { db, serverMeta, connectedServerId, setActiveModal } = useVoipStore();

  const srv = db.virtual_server.find((s) => s.server_id === serverId);
  if (!srv) return null;

  const meta = serverMeta[srv.server_id];
  const onlineClients = getServerOnlineClients(db, srv.server_id);
  const channelCount = db.channel.filter((c) => c.server_id === srv.server_id).length;
  const banCount = db.ban_rule.filter((b) => b.server_id === srv.server_id).length;
  const isConnected = connectedServerId === srv.server_id;

  return (
    <ModalBackdrop
      title={`Server Information — ${srv.server_name}`}
      subtitle={`virtual_server #${srv.server_id} · ${meta?.address ?? 'localhost'}:${srv.server_port}`}
      onClose={onClose}
    >
      <div className="p-5 space-y-4 text-xs">
        <div className="rounded-xl border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] divide-y divide-[var(--ts-border)]">
          <div className="px-3.5 py-2.5 flex justify-between">
            <span className="text-[var(--ts-text-secondary)]">Server Name</span>
            <span className="font-semibold text-[var(--ts-text-primary)]">{srv.server_name}</span>
          </div>
          <div className="px-3.5 py-2.5 flex justify-between">
            <span className="text-[var(--ts-text-secondary)]">Address & UDP Port</span>
            <span className="font-mono-data text-[var(--ts-text-primary)]">
              {meta?.address ?? 'localhost'}:{srv.server_port}
            </span>
          </div>
          <div className="px-3.5 py-2.5 flex justify-between">
            <span className="text-[var(--ts-text-secondary)]">Client Status</span>
            <span className={isConnected ? 'text-[#38C77B] font-semibold' : 'text-[var(--ts-text-secondary)]'}>
              {isConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          <div className="px-3.5 py-2.5 flex justify-between">
            <span className="text-[var(--ts-text-secondary)]">Online / Max Clients</span>
            <span className="font-mono-data text-[var(--ts-text-primary)]">
              {onlineClients.length} / {srv.max_clients} ({Math.round((onlineClients.length / srv.max_clients) * 100)}%)
            </span>
          </div>
          <div className="px-3.5 py-2.5 flex justify-between">
            <span className="text-[var(--ts-text-secondary)]">Channels / Ban Rules</span>
            <span className="font-mono-data text-[var(--ts-text-primary)]">
              {channelCount} channels · {banCount} bans
            </span>
          </div>
          <div className="px-3.5 py-2.5 flex justify-between">
            <span className="text-[var(--ts-text-secondary)]">Password Protected</span>
            <span className="text-[var(--ts-text-primary)]">
              {srv.server_password ? 'Yes' : 'No (Open)'}
            </span>
          </div>
          <div className="px-3.5 py-2.5 flex justify-between">
            <span className="text-[var(--ts-text-secondary)]">Created At</span>
            <span className="font-mono-data text-[var(--ts-text-secondary)]">{srv.created_at}</span>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--ts-border)]">
          <button
            type="button"
            onClick={() => setActiveModal({ type: 'bans', serverId: srv.server_id })}
            className="px-3 py-1.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-[var(--ts-text-primary)] flex items-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-[#E45B65]" />
            <span>Ban List</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveModal({ type: 'permissions', serverId: srv.server_id })}
            className="px-3 py-1.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-[var(--ts-text-primary)] flex items-center gap-1.5 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5 text-[#4C8DFF]" />
            <span>Permissions</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveModal({ type: 'server', mode: 'edit', serverId: srv.server_id })}
            className="px-3 py-1.5 rounded-lg bg-[#4C8DFF] text-white font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Server className="w-3.5 h-3.5" />
            <span>Edit Server</span>
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
};
