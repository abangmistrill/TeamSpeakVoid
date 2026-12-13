import React from 'react';
import { MicOff, Shield, Users, VolumeX } from 'lucide-react';
import { useVoipStore } from '../hooks/useVoipStore';
import { getPrimaryRoleLabel, getClientTalkPower } from '../utils/permissions';
import { AvatarBadge } from './AvatarBadge';

export const MemberSidebar: React.FC<{ width: number }> = ({ width }) => {
  const {
    db,
    selectedServerId,
    connectedServerId,
    currentClientId,
    audioState,
    setActiveModal,
  } = useVoipStore();

  const serverId = selectedServerId ?? connectedServerId ?? db.virtual_server[0]?.server_id;
  const server = db.virtual_server.find((s) => s.server_id === serverId);
  if (!server) return null;

  const clients = db.client.filter((c) => c.server_id === server.server_id);
  const activeClients = clients
    .filter((c) => c.status === 'ACTIVE')
    .sort((a, b) => a.nickname.localeCompare(b.nickname));
  const offlineClients = clients
    .filter((c) => c.status === 'OFFLINE')
    .sort((a, b) => a.nickname.localeCompare(b.nickname));

  const getChannelName = (channelId: number | null) => {
    if (!channelId) return 'Disconnected';
    return db.channel.find((c) => c.channel_id === channelId)?.channel_name ?? 'Unknown';
  };

  return (
    <aside
      style={{ width }}
      className="hidden xl:flex shrink-0 flex-col border-l border-[var(--ts-border)] bg-[var(--ts-bg-sidebar)] select-none"
    >
      <div className="px-3.5 py-3 border-b border-[var(--ts-border)] flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ts-text-primary)]">
          <Users className="w-3.5 h-3.5 text-[#4C8DFF]" />
          <span>Server Members</span>
        </div>
        <span className="text-[11px] font-mono-data text-[var(--ts-text-secondary)]">
          {activeClients.length}/{clients.length}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2.5 space-y-4">
        {/* Online */}
        <div>
          <div className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--ts-text-secondary)]">
            Online — {activeClients.length}
          </div>
          <div className="space-y-1">
            {activeClients.map((c) => {
              const ua = audioState[c.client_id];
              const role = getPrimaryRoleLabel(db, c);
              const talkPower = getClientTalkPower(db, c.client_id);
              const isMe = c.client_id === currentClientId;

              return (
                <button
                  key={c.client_id}
                  type="button"
                  onClick={() => setActiveModal({ type: 'userProfile', clientId: c.client_id })}
                  className="w-full px-2 py-1.5 rounded-md flex items-center justify-between gap-2 text-left hover:bg-[var(--ts-hover)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <AvatarBadge
                      nickname={c.nickname}
                      size="sm"
                      speaking={Boolean(ua?.speaking && !ua?.micMuted)}
                      colorSeed={c.client_id}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-xs font-medium truncate ${
                            isMe ? 'text-[#68B9FF]' : 'text-[var(--ts-text-primary)]'
                          }`}
                        >
                          {c.nickname}
                        </span>
                        {role === 'Server Admin' && (
                          <Shield className="w-3 h-3 text-[#F5B942] shrink-0" />
                        )}
                      </div>
                      <div className="text-[10px] text-[var(--ts-text-secondary)] truncate">
                        {getChannelName(c.channel_id)} · TP {talkPower}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {ua?.micMuted && <MicOff className="w-3 h-3 text-[#E45B65]" />}
                    {ua?.deafened && <VolumeX className="w-3 h-3 text-[#E45B65]" />}
                  </div>
                </button>
              );
            })}
            {activeClients.length === 0 && (
              <div className="px-2 py-2 text-xs text-[var(--ts-text-secondary)]">
                No active clients online.
              </div>
            )}
          </div>
        </div>

        {/* Offline */}
        <div>
          <div className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--ts-text-secondary)]">
            Offline — {offlineClients.length}
          </div>
          <div className="space-y-1">
            {offlineClients.map((c) => {
              const role = getPrimaryRoleLabel(db, c);
              return (
                <button
                  key={c.client_id}
                  type="button"
                  onClick={() => setActiveModal({ type: 'userProfile', clientId: c.client_id })}
                  className="w-full px-2 py-1.5 rounded-md flex items-center gap-2 text-left hover:bg-[var(--ts-hover)] transition-colors cursor-pointer opacity-70 hover:opacity-100"
                >
                  <AvatarBadge
                    nickname={c.nickname}
                    size="sm"
                    online={false}
                    colorSeed={c.client_id}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-[var(--ts-text-primary)] truncate">
                      {c.nickname}
                    </div>
                    <div className="text-[10px] text-[var(--ts-text-secondary)] truncate">
                      {role}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick Server Ban & Info Actions */}
      <div className="p-2 border-t border-[var(--ts-border)] flex items-center gap-1.5 text-[11px]">
        <button
          type="button"
          onClick={() => setActiveModal({ type: 'bans', serverId: server.server_id })}
          className="flex-1 h-7 px-2 rounded-md border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#E45B65]/50 text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] whitespace-nowrap transition-colors cursor-pointer"
        >
          Bans ({db.ban_rule.filter((b) => b.server_id === server.server_id).length})
        </button>
        <button
          type="button"
          onClick={() => setActiveModal({ type: 'serverInfo', serverId: server.server_id })}
          className="flex-1 h-7 px-2 rounded-md border border-[#4C8DFF]/40 bg-[#4C8DFF]/12 hover:bg-[#4C8DFF]/20 text-[#68B9FF] font-medium whitespace-nowrap transition-colors cursor-pointer"
        >
          Server Info
        </button>
      </div>
    </aside>
  );
};
