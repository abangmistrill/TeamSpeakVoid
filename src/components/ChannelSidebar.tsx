import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  Headphones,
  Info,
  Lock,
  MicOff,
  Music,
  Plus,
  Shield,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useVoipStore } from '../hooks/useVoipStore';
import { Channel, Client } from '../types/teamspeak';
import {
  getChannelActiveClients,
  getServerOnlineClients,
  sortChannelsHierarchically,
} from '../utils/databaseEngine';
import { canBanClient, canCreateChannel, canKickClient, canMuteOrMove, getPrimaryRoleLabel } from '../utils/permissions';
import { AvatarBadge } from './AvatarBadge';

export const ChannelSidebar: React.FC<{ width: number }> = ({ width }) => {
  const {
    db,
    serverMeta,
    channelPasswords,
    connectedServerId,
    selectedServerId,
    currentClientId,
    currentChannelId,
    selectedChannelId,
    audioState,
    searchQuery,
    setSelectedChannelId,
    setActiveViewMode,
    setActiveModal,
    openContextMenu,
    joinVoiceChannel,
    updateChannel,
    deleteChannel,
    muteClientByMod,
    kickClient,
    banClient,
    connectToServer,
    disconnectFromServer,
    settings,
  } = useVoipStore();

  const [collapsedIds, setCollapsedIds] = useState<Record<number, boolean>>({});
  const [dragChannelId, setDragChannelId] = useState<number | null>(null);
  const [passwordPromptChannel, setPasswordPromptChannel] = useState<Channel | null>(null);
  const [channelPwdInput, setChannelPwdInput] = useState('');

  const activeServerId = selectedServerId ?? connectedServerId ?? db.virtual_server[0]?.server_id;
  const server = db.virtual_server.find((s) => s.server_id === activeServerId);
  const isConnectedToThis = connectedServerId === activeServerId;

  const onlineClients = useMemo(
    () => (server ? getServerOnlineClients(db, server.server_id) : []),
    [db, server]
  );

  const serverChannels = useMemo(() => {
    if (!server) return [];
    const list = sortChannelsHierarchically(
      db.channel.filter((c) => c.server_id === server.server_id)
    );
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((c) => {
      const chMatch = c.channel_name.toLowerCase().includes(q);
      const userMatch = getChannelActiveClients(db, c.channel_id).some((cl) =>
        cl.nickname.toLowerCase().includes(q)
      );
      return chMatch || userMatch;
    });
  }, [db, server, searchQuery]);

  if (!server) {
    return (
      <aside
        style={{ width }}
        className="shrink-0 border-r border-[var(--ts-border)] bg-[var(--ts-bg-sidebar)] flex items-center justify-center p-4 text-xs text-[var(--ts-text-secondary)]"
      >
        Select or create a virtual server
      </aside>
    );
  }

  const toggleCollapse = (channelId: number) => {
    setCollapsedIds((prev) => ({ ...prev, [channelId]: !prev[channelId] }));
  };

  const handleJoinChannel = (ch: Channel) => {
    if (!isConnectedToThis) {
      setSelectedChannelId(ch.channel_id);
      setActiveViewMode('server');
      return;
    }
    const reqPwd = channelPasswords[ch.channel_id];
    if (reqPwd && reqPwd.length > 0 && currentChannelId !== ch.channel_id) {
      setPasswordPromptChannel(ch);
      setChannelPwdInput('');
      return;
    }
    joinVoiceChannel(ch.channel_id);
  };

  const handleChannelContextMenu = (e: React.MouseEvent, ch: Channel) => {
    e.preventDefault();
    const canManageCh = !currentClientId || canCreateChannel(db, currentClientId);
    openContextMenu(e.clientX, e.clientY, [
      {
        id: 'join',
        label: isConnectedToThis ? 'Switch to Channel' : 'Inspect Channel',
        onClick: () => handleJoinChannel(ch),
      },
      {
        id: 'files',
        label: 'Open File Browser',
        onClick: () => setActiveModal({ type: 'files', channelId: ch.channel_id }),
      },
      {
        id: 'sub',
        label: 'Create Sub-Channel',
        disabled: !canManageCh,
        dividerBefore: true,
        onClick: () =>
          setActiveModal({
            type: 'channel',
            mode: 'create',
            serverId: server.server_id,
            parentChannelId: ch.channel_id,
          }),
      },
      {
        id: 'edit',
        label: 'Edit Channel',
        disabled: !canManageCh,
        onClick: () =>
          setActiveModal({
            type: 'channel',
            mode: 'edit',
            serverId: server.server_id,
            channelId: ch.channel_id,
          }),
      },
      {
        id: 'delete',
        label: 'Delete Channel',
        danger: true,
        disabled: !canManageCh,
        dividerBefore: true,
        onClick: () =>
          setActiveModal({
            type: 'confirm',
            title: 'Delete Channel',
            message: `Delete channel "${ch.channel_name}"? Active members will be moved and channel messages removed.`,
            confirmLabel: 'Delete Channel',
            danger: true,
            onConfirm: () => deleteChannel(ch.channel_id),
          }),
      },
    ]);
  };

  const handleUserContextMenu = (e: React.MouseEvent, client: Client) => {
    e.preventDefault();
    const canMod = currentClientId ? canMuteOrMove(db, currentClientId) : false;
    const canKick = currentClientId ? canKickClient(db, currentClientId, client.client_id) : false;
    const canBan = currentClientId ? canBanClient(db, currentClientId, client.client_id) : false;

    openContextMenu(e.clientX, e.clientY, [
      {
        id: 'profile',
        label: 'View Client Profile',
        onClick: () => setActiveModal({ type: 'userProfile', clientId: client.client_id }),
      },
      {
        id: 'mute',
        label: audioState[client.client_id]?.micMuted ? 'Unmute Client' : 'Mute Client',
        disabled: !canMod || !isConnectedToThis,
        dividerBefore: true,
        onClick: () => muteClientByMod(client.client_id),
      },
      {
        id: 'kick',
        label: 'Kick from Server',
        disabled: !canKick || !isConnectedToThis,
        danger: true,
        onClick: () => kickClient(client.client_id),
      },
      {
        id: 'ban',
        label: 'Ban Client',
        disabled: !canBan || !isConnectedToThis,
        danger: true,
        onClick: () =>
          setActiveModal({
            type: 'confirm',
            title: `Ban ${client.nickname}`,
            message: `Ban ${client.nickname} (${client.client_unique_id}) from ${server.server_name}?`,
            confirmLabel: 'Ban Client',
            danger: true,
            onConfirm: () => banClient(client.client_id, 'Banned by Administrator'),
          }),
      },
    ]);
  };

  const parentChannels = serverChannels.filter((c) => c.parent_channel_id === null);
  const childrenByParent = new Map<number, Channel[]>();
  for (const ch of serverChannels) {
    if (ch.parent_channel_id !== null) {
      const arr = childrenByParent.get(ch.parent_channel_id) ?? [];
      arr.push(ch);
      childrenByParent.set(ch.parent_channel_id, arr);
    }
  }

  const renderChannelNode = (ch: Channel, depth: number) => {
    const subChannels = childrenByParent.get(ch.channel_id) ?? [];
    const occupants = getChannelActiveClients(db, ch.channel_id);
    const hasChildren = subChannels.length > 0 || occupants.length > 0;
    const isCollapsed = !!collapsedIds[ch.channel_id];
    const isSelected = selectedChannelId === ch.channel_id;
    const isMyChannel = isConnectedToThis && currentChannelId === ch.channel_id;
    const isPassworded = Boolean(channelPasswords[ch.channel_id]);
    const isMusic = ch.codec === 5;
    const isModerated = ch.needed_talk_power > 0;

    return (
      <div key={ch.channel_id} className="select-none">
        <div
          draggable
          onDragStart={() => setDragChannelId(ch.channel_id)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (dragChannelId && dragChannelId !== ch.channel_id && ch.parent_channel_id === null) {
              updateChannel(dragChannelId, { parent_channel_id: ch.channel_id });
            }
            setDragChannelId(null);
          }}
          onClick={() => {
            setSelectedChannelId(ch.channel_id);
            setActiveViewMode('server');
          }}
          onDoubleClick={() => handleJoinChannel(ch)}
          onContextMenu={(e) => handleChannelContextMenu(e, ch)}
          style={{ paddingLeft: `${8 + depth * 14}px` }}
          className={`group pr-2 py-1.5 mx-1.5 rounded-md flex items-center justify-between gap-1.5 text-xs cursor-pointer transition-colors ${
            isMyChannel
              ? 'bg-[#38C77B]/12 text-[var(--ts-text-primary)] font-medium'
              : isSelected
              ? 'bg-[var(--ts-selected)] text-[var(--ts-text-primary)] font-medium'
              : 'text-[var(--ts-text-secondary)] hover:bg-[var(--ts-hover)] hover:text-[var(--ts-text-primary)]'
          }`}
          title={`${ch.channel_name} · Double-click to ${isConnectedToThis ? 'join voice' : 'inspect'}`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (hasChildren) toggleCollapse(ch.channel_id);
              }}
              className={`w-4 h-4 flex items-center justify-center shrink-0 rounded hover:bg-[var(--ts-hover)] ${
                hasChildren ? 'opacity-80' : 'opacity-0 pointer-events-none'
              }`}
              aria-label="Toggle channel"
            >
              {isCollapsed ? (
                <ChevronRight className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>

            {subChannels.length > 0 ? (
              isCollapsed ? (
                <Folder className="w-3.5 h-3.5 shrink-0 text-[#F5B942]" />
              ) : (
                <FolderOpen className="w-3.5 h-3.5 shrink-0 text-[#F5B942]" />
              )
            ) : isPassworded ? (
              <Lock className="w-3.5 h-3.5 shrink-0 text-[#F5B942]" />
            ) : isMusic ? (
              <Music className="w-3.5 h-3.5 shrink-0 text-[#68B9FF]" />
            ) : (
              <Volume2
                className={`w-3.5 h-3.5 shrink-0 ${
                  isMyChannel ? 'text-[#38C77B]' : 'text-[var(--ts-text-secondary)]'
                }`}
              />
            )}

            <span className="truncate">{ch.channel_name}</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isModerated && (
              <span title={`Moderated (Talk Power ${ch.needed_talk_power})`}>
                <Shield className="w-3 h-3 text-[#F5B942]" />
              </span>
            )}
            <span className="text-[10px] font-mono-data text-[var(--ts-text-secondary)]">
              {occupants.length}/{ch.max_clients}
            </span>
          </div>
        </div>

        {/* Occupants and nested sub-channels */}
        {!isCollapsed && (
          <div className="mt-0.5 space-y-0.5">
            {occupants.map((u) => {
              const ua = audioState[u.client_id] ?? {
                micMuted: false,
                deafened: false,
                speaking: false,
                awayMessage: null,
              };
              const isMe = u.client_id === currentClientId;
              const role = getPrimaryRoleLabel(db, u);
              return (
                <div
                  key={u.client_id}
                  onClick={() => setActiveModal({ type: 'userProfile', clientId: u.client_id })}
                  onContextMenu={(e) => handleUserContextMenu(e, u)}
                  style={{ paddingLeft: `${28 + depth * 14}px` }}
                  className="pr-2.5 py-1 mx-1.5 rounded-md flex items-center justify-between gap-2 text-xs hover:bg-[var(--ts-hover)] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <AvatarBadge
                      nickname={u.nickname}
                      size="xs"
                      speaking={ua.speaking && !ua.micMuted && !ua.deafened}
                      colorSeed={u.client_id}
                    />
                    <span
                      className={`truncate ${
                        isMe
                          ? 'text-[#68B9FF] font-semibold'
                          : ua.speaking
                          ? 'text-[#38C77B] font-medium'
                          : 'text-[var(--ts-text-primary)]'
                      }`}
                    >
                      {u.nickname}
                    </span>
                    {role === 'Server Admin' && (
                      <span className="text-[10px] text-[#F5B942] shrink-0" title="Server Admin">
                        SA
                      </span>
                    )}
                    {role === 'Moderator' && (
                      <span className="text-[10px] text-[#68B9FF] shrink-0" title="Moderator">
                        M
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {ua.speaking && !ua.micMuted && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#38C77B]" title="Speaking" />
                    )}
                    {ua.micMuted && (
                      <MicOff className="w-3 h-3 text-[#E45B65]" aria-label="Muted" />
                    )}
                    {ua.deafened && (
                      <VolumeX className="w-3 h-3 text-[#E45B65]" aria-label="Deafened" />
                    )}
                  </div>
                </div>
              );
            })}

            {subChannels.map((sub) => renderChannelNode(sub, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      style={{ width }}
      className="shrink-0 flex flex-col border-r border-[var(--ts-border)] bg-[var(--ts-bg-sidebar)] select-none"
    >
      {/* Server Header */}
      <div className="px-3.5 py-3 border-b border-[var(--ts-border)]">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[var(--ts-text-primary)] truncate">
              {server.server_name}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 text-[11px]">
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnectedToThis ? 'bg-[#38C77B]' : 'bg-[#9DA4B0]/50'
                }`}
              />
              <span
                className={
                  isConnectedToThis ? 'text-[#38C77B] font-medium' : 'text-[var(--ts-text-secondary)]'
                }
              >
                {isConnectedToThis ? 'Connected' : 'Disconnected'}
              </span>
              <span className="text-[var(--ts-text-secondary)]">·</span>
              <span className="text-[var(--ts-text-secondary)] font-mono-data">
                :{server.server_port}
              </span>
            </div>
          </div>

          {!isConnectedToThis ? (
            <button
              type="button"
              onClick={() => {
                const meta = serverMeta[server.server_id];
                if (server.server_password) {
                  setActiveModal({ type: 'connect', prefillServerId: server.server_id });
                } else {
                  connectToServer({
                    serverId: server.server_id,
                    address: meta?.address ?? 'localhost',
                    port: server.server_port,
                    nickname: settings.account.nickname,
                    uniqueId: settings.account.uniqueId,
                  });
                }
              }}
              className="h-7 px-3 rounded-md text-[11px] font-semibold bg-[#4C8DFF] text-white hover:bg-[#3A7DF0] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Connect
            </button>
          ) : (
            <button
              type="button"
              onClick={() => disconnectFromServer('DISCONNECT')}
              className="h-7 px-2.5 rounded-md text-[11px] font-medium border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-[var(--ts-text-secondary)] hover:text-[#E45B65] hover:border-[#E45B65]/50 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Disconnect
            </button>
          )}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[var(--ts-text-secondary)]">
          <span className="font-mono-data font-medium whitespace-nowrap">
            {onlineClients.length}/{server.max_clients} Clients
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveModal({ type: 'serverInfo', serverId: server.server_id })}
              className="h-6 px-2 rounded border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/50 flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
              title="Server Information"
            >
              <Info className="w-3 h-3" />
              <span>Info</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveModal({
                  type: 'channel',
                  mode: 'create',
                  serverId: server.server_id,
                  parentChannelId: null,
                })
              }
              className="h-6 px-2 rounded border border-[#4C8DFF]/40 bg-[#4C8DFF]/12 text-[#68B9FF] hover:bg-[#4C8DFF]/20 flex items-center gap-1 font-medium whitespace-nowrap transition-colors cursor-pointer"
              title="Create Channel"
            >
              <Plus className="w-3 h-3" />
              <span>Channel</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hierarchical Channel Tree */}
      <div className="flex-1 overflow-y-auto py-2 space-y-0.5">
        <div className="px-3.5 pb-1 text-[10px] font-semibold tracking-wider uppercase text-[var(--ts-text-secondary)]">
          Channels
        </div>
        {parentChannels.map((ch) => renderChannelNode(ch, 0))}
        {serverChannels.length === 0 && (
          <div className="px-4 py-6 text-center text-xs text-[var(--ts-text-secondary)]">
            No matching channels found.
          </div>
        )}
      </div>

      {/* Password prompt inline modal when joining locked channel */}
      {passwordPromptChannel && (
        <div className="p-3 border-t border-[var(--ts-border)] bg-[var(--ts-bg-panel)]">
          <div className="text-xs font-semibold text-[var(--ts-text-primary)] mb-1">
            Password for {passwordPromptChannel.channel_name}
          </div>
          <div className="flex gap-1.5">
            <input
              type="password"
              value={channelPwdInput}
              onChange={(e) => setChannelPwdInput(e.target.value)}
              placeholder="Channel password"
              className="flex-1 px-2 py-1 text-xs rounded border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
              autoFocus
            />
            <button
              type="button"
              onClick={() => {
                const ok = joinVoiceChannel(passwordPromptChannel.channel_id, channelPwdInput);
                if (ok) setPasswordPromptChannel(null);
              }}
              className="px-2.5 py-1 rounded text-xs font-medium bg-[#4C8DFF] text-white cursor-pointer"
            >
              Join
            </button>
            <button
              type="button"
              onClick={() => setPasswordPromptChannel(null)}
              className="px-2 py-1 rounded text-xs text-[var(--ts-text-secondary)] hover:bg-[var(--ts-hover)] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Footer Quick Server Tools */}
      <div className="p-2 border-t border-[var(--ts-border)] grid grid-cols-2 gap-1.5 text-[11px]">
        <button
          type="button"
          onClick={() => setActiveModal({ type: 'permissions', serverId: server.server_id })}
          className="h-7 px-2 rounded-md border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#4C8DFF]/50 text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
          title="Server Groups & Permissions"
        >
          <Shield className="w-3 h-3 text-[#4C8DFF] shrink-0" />
          <span className="truncate">Permissions</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveModal({ type: 'bans', serverId: server.server_id })}
          className="h-7 px-2 rounded-md border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#E45B65]/50 text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
          title="Ban Rules Management"
        >
          <ShieldAlert className="w-3 h-3 text-[#E45B65] shrink-0" />
          <span className="truncate">Ban List</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveModal({ type: 'sessions', serverId: server.server_id })}
          className="h-7 px-2 rounded-md border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#4C8DFF]/50 text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
          title="Session History Logs"
        >
          <Headphones className="w-3 h-3 text-[#68B9FF] shrink-0" />
          <span className="truncate">Sessions</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveViewMode('analytics')}
          className="h-7 px-2 rounded-md border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#38C77B]/50 text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
          title="Server & Session Analytics"
        >
          <BarChart3 className="w-3 h-3 text-[#38C77B] shrink-0" />
          <span className="truncate">Analytics</span>
        </button>
      </div>
    </aside>
  );
};
