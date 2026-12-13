import React, { useState } from 'react';
import {
  Ban,
  MessageSquare,
  MicOff,
  MoveRight,
  Radio,
  Shield,
  UserX,
} from 'lucide-react';
import { useVoipStore } from '../../hooks/useVoipStore';
import {
  canBanClient,
  canKickClient,
  canManagePermissions,
  canMuteOrMove,
  getClientGroups,
  getClientTalkPower,
} from '../../utils/permissions';
import { AvatarBadge } from '../AvatarBadge';
import { ModalBackdrop } from './ModalBackdrop';

export const UserProfileModal: React.FC<{ clientId: number; onClose: () => void }> = ({
  clientId,
  onClose,
}) => {
  const {
    db,
    connectedServerId,
    currentClientId,
    audioState,
    setSelectedChannelId,
    setActiveViewMode,
    setWhisperTargetId,
    muteClientByMod,
    moveClientToChannel,
    kickClient,
    banClient,
    setActiveModal,
  } = useVoipStore();

  const client = db.client.find((c) => c.client_id === clientId);
  const [moveTargetId, setMoveTargetId] = useState<string>('');
  const [banReason, setBanReason] = useState('Violated server rules');
  const [showBanForm, setShowBanForm] = useState(false);

  if (!client) return null;

  const groups = getClientGroups(db, client.client_id);
  const serverGroups = groups.filter((g) => g.group_type === 'SERVER');
  const channelGroups = groups.filter((g) => g.group_type === 'CHANNEL');
  const channel = db.channel.find((c) => c.channel_id === client.channel_id);
  const serverChannels = db.channel.filter((c) => c.server_id === client.server_id);
  const talkPower = getClientTalkPower(db, client.client_id);
  const ua = audioState[client.client_id];

  const isConnectedSameServer = Boolean(
    connectedServerId && connectedServerId === client.server_id && currentClientId
  );
  const allowMuteMove =
    isConnectedSameServer && currentClientId ? canMuteOrMove(db, currentClientId) : false;
  const allowKick =
    isConnectedSameServer && currentClientId
      ? canKickClient(db, currentClientId, client.client_id)
      : false;
  const allowBan =
    isConnectedSameServer && currentClientId
      ? canBanClient(db, currentClientId, client.client_id)
      : false;
  const allowViewPerms =
    !currentClientId || canManagePermissions(db, currentClientId);

  return (
    <ModalBackdrop
      title={`Client Profile — ${client.nickname}`}
      subtitle={`client_id #${client.client_id} · Registered ${client.registered_at.slice(0, 10)}`}
      onClose={onClose}
    >
      <div className="p-5 space-y-4">
        {/* Top Identity Row */}
        <div className="flex items-center gap-4">
          <AvatarBadge
            nickname={client.nickname}
            size="lg"
            speaking={Boolean(ua?.speaking && !ua?.micMuted)}
            online={client.status === 'ACTIVE'}
            colorSeed={client.client_id}
          />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-[var(--ts-text-primary)] truncate">
                {client.nickname}
              </h3>
              <span
                className={`text-[11px] font-mono-data font-semibold ${
                  client.status === 'ACTIVE' ? 'text-[#38C77B]' : 'text-[var(--ts-text-secondary)]'
                }`}
              >
                {client.status}
              </span>
            </div>
            <div className="text-xs font-mono-data text-[var(--ts-text-secondary)] truncate">
              Unique ID: {client.client_unique_id}
            </div>
            <div className="text-xs font-mono-data text-[var(--ts-text-secondary)]">
              IP: {client.ip_address ?? 'Hidden'} · Talk Power: {talkPower}
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="rounded-xl border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] divide-y divide-[var(--ts-border)] text-xs">
          <div className="px-3.5 py-2.5 flex items-center justify-between">
            <span className="text-[var(--ts-text-secondary)]">Current Channel</span>
            <span className="font-medium text-[var(--ts-text-primary)]">
              {channel ? channel.channel_name : 'Not in channel (Offline)'}
            </span>
          </div>
          <div className="px-3.5 py-2.5 flex items-center justify-between gap-4">
            <span className="text-[var(--ts-text-secondary)] shrink-0">Server Groups</span>
            <span className="font-medium text-[var(--ts-text-primary)] text-right">
              {serverGroups.map((g) => g.group_name).join(', ') || 'None'}
            </span>
          </div>
          <div className="px-3.5 py-2.5 flex items-center justify-between gap-4">
            <span className="text-[var(--ts-text-secondary)] shrink-0">Channel Groups</span>
            <span className="font-medium text-[var(--ts-text-primary)] text-right">
              {channelGroups.map((g) => g.group_name).join(', ') || 'None'}
            </span>
          </div>
        </div>

        {/* Communication Actions */}
        <div className="flex flex-wrap gap-2">
          {client.channel_id && (
            <button
              type="button"
              onClick={() => {
                setSelectedChannelId(client.channel_id!);
                setActiveViewMode('server');
                onClose();
              }}
              className="px-3 py-1.5 rounded-lg bg-[#4C8DFF] hover:bg-[#3A7DF0] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Open Channel Chat</span>
            </button>
          )}

          {client.status === 'ACTIVE' && client.client_id !== currentClientId && isConnectedSameServer && (
            <button
              type="button"
              onClick={() => {
                setWhisperTargetId(client.client_id);
                onClose();
              }}
              className="px-3 py-1.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-xs font-medium text-[var(--ts-text-primary)] hover:border-[#4C8DFF] flex items-center gap-1.5 cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5 text-[#68B9FF]" />
              <span>Set as Whisper Target</span>
            </button>
          )}

          {allowViewPerms && (
            <button
              type="button"
              onClick={() =>
                setActiveModal({ type: 'permissions', serverId: client.server_id })
              }
              className="px-3 py-1.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-xs font-medium text-[var(--ts-text-primary)] hover:border-[#4C8DFF] flex items-center gap-1.5 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5 text-[#4C8DFF]" />
              <span>View Permissions</span>
            </button>
          )}
        </div>

        {/* Role-gated Admin / Moderator Actions */}
        {(allowMuteMove || allowKick || allowBan) && client.status === 'ACTIVE' && (
          <div className="pt-3 border-t border-[var(--ts-border)] space-y-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ts-text-secondary)]">
              Moderation Controls
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {allowMuteMove && (
                <button
                  type="button"
                  onClick={() => muteClientByMod(client.client_id)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-xs font-medium text-[var(--ts-text-primary)] hover:border-[#F5B942] flex items-center gap-1.5 cursor-pointer"
                >
                  <MicOff className="w-3.5 h-3.5 text-[#F5B942]" />
                  <span>{ua?.micMuted ? 'Unmute Client' : 'Mute Client'}</span>
                </button>
              )}

              {allowMuteMove && (
                <div className="flex items-center gap-1">
                  <select
                    value={moveTargetId}
                    onChange={(e) => setMoveTargetId(e.target.value)}
                    className="px-2 py-1.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-xs text-[var(--ts-text-primary)]"
                  >
                    <option value="">Move to channel...</option>
                    {serverChannels.map((ch) => (
                      <option key={ch.channel_id} value={ch.channel_id}>
                        {ch.channel_name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!moveTargetId}
                    onClick={() => {
                      if (moveTargetId) {
                        moveClientToChannel(client.client_id, Number(moveTargetId));
                        setMoveTargetId('');
                      }
                    }}
                    className="p-1.5 rounded-lg bg-[#4C8DFF] text-white disabled:opacity-40 cursor-pointer"
                    title="Move Client"
                  >
                    <MoveRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {allowKick && (
                <button
                  type="button"
                  onClick={() => {
                    kickClient(client.client_id);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#F5B942]/15 border border-[#F5B942]/40 text-[#F5B942] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <UserX className="w-3.5 h-3.5" />
                  <span>Kick</span>
                </button>
              )}

              {allowBan && (
                <button
                  type="button"
                  onClick={() => setShowBanForm((s) => !s)}
                  className="px-3 py-1.5 rounded-lg bg-[#E45B65]/15 border border-[#E45B65]/40 text-[#E45B65] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Ban</span>
                </button>
              )}
            </div>

            {showBanForm && allowBan && (
              <div className="p-3 rounded-lg border border-[#E45B65]/40 bg-[#E45B65]/8 flex items-center gap-2">
                <input
                  type="text"
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  placeholder="Ban reason..."
                  className="flex-1 px-2.5 py-1.5 text-xs rounded border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    banClient(client.client_id, banReason);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded bg-[#E45B65] text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm Ban
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </ModalBackdrop>
  );
};
