import React from 'react';
import {
  BarChart3,
  Home,
  PlugZap,
  Plus,
  Server,
  Star,
} from 'lucide-react';
import { useVoipStore } from '../hooks/useVoipStore';
import { VirtualServer } from '../types/teamspeak';

export const ServerRail: React.FC = () => {
  const {
    db,
    serverMeta,
    connectedServerId,
    selectedServerId,
    activeViewMode,
    setActiveViewMode,
    setSelectedServerId,
    setSelectedChannelId,
    setActiveModal,
    openContextMenu,
    connectToServer,
    disconnectFromServer,
    deleteServer,
    toggleServerFavorite,
    settings,
    addToast,
  } = useVoipStore();

  const favoriteServers = db.virtual_server.filter(
    (s) => serverMeta[s.server_id]?.is_favorite
  );
  const otherServers = db.virtual_server.filter(
    (s) => !serverMeta[s.server_id]?.is_favorite
  );

  const handleSelectServer = (srv: VirtualServer) => {
    setSelectedServerId(srv.server_id);
    const firstCh = db.channel.find((c) => c.server_id === srv.server_id);
    if (firstCh) setSelectedChannelId(firstCh.channel_id);
    setActiveViewMode('server');
  };

  const handleContextMenu = (e: React.MouseEvent, srv: VirtualServer) => {
    e.preventDefault();
    const isConnected = connectedServerId === srv.server_id;
    const meta = serverMeta[srv.server_id];
    const addr = `${meta?.address ?? 'localhost'}:${srv.server_port}`;

    openContextMenu(e.clientX, e.clientY, [
      {
        id: 'connect',
        label: isConnected ? 'Connected' : 'Connect',
        disabled: isConnected,
        onClick: () => {
          connectToServer({
            serverId: srv.server_id,
            address: meta?.address ?? 'localhost',
            port: srv.server_port,
            nickname: settings.account.nickname,
            uniqueId: settings.account.uniqueId,
          });
        },
      },
      {
        id: 'disconnect',
        label: 'Disconnect',
        disabled: !isConnected,
        onClick: () => disconnectFromServer('DISCONNECT'),
      },
      {
        id: 'fav',
        label: meta?.is_favorite ? 'Remove from Favorites' : 'Add to Favorites',
        dividerBefore: true,
        onClick: () => toggleServerFavorite(srv.server_id),
      },
      {
        id: 'copy',
        label: 'Copy Server Address',
        onClick: () => {
          navigator.clipboard?.writeText(addr).catch(() => {});
          addToast('Address Copied', addr, 'info');
        },
      },
      {
        id: 'edit',
        label: 'Edit Server',
        dividerBefore: true,
        onClick: () => setActiveModal({ type: 'server', mode: 'edit', serverId: srv.server_id }),
      },
      {
        id: 'settings',
        label: 'Server Settings & Info',
        onClick: () => setActiveModal({ type: 'serverInfo', serverId: srv.server_id }),
      },
      {
        id: 'delete',
        label: 'Delete Server',
        danger: true,
        dividerBefore: true,
        onClick: () =>
          setActiveModal({
            type: 'confirm',
            title: 'Delete Virtual Server',
            message: `Are you sure you want to permanently delete "${srv.server_name}" and all its channels, files, and logs?`,
            confirmLabel: 'Delete Server',
            danger: true,
            onConfirm: () => deleteServer(srv.server_id),
          }),
      },
    ]);
  };

  const renderServerButton = (srv: VirtualServer) => {
    const isConnected = connectedServerId === srv.server_id;
    const isSelected = activeViewMode === 'server' && selectedServerId === srv.server_id;
    const meta = serverMeta[srv.server_id];
    const initials = srv.server_name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    return (
      <div key={srv.server_id} className="relative group flex items-center justify-center">
        {/* Active selection indicator bar */}
        {(isSelected || isConnected) && (
          <span
            className={`absolute left-0 w-1 rounded-r-full transition-all ${
              isConnected ? 'h-6 bg-[#38C77B]' : 'h-4 bg-[#4C8DFF]'
            }`}
          />
        )}

        <button
          type="button"
          onClick={() => handleSelectServer(srv)}
          onDoubleClick={() => {
            if (!isConnected) {
              if (srv.server_password) {
                setActiveModal({ type: 'connect', prefillServerId: srv.server_id });
              } else {
                connectToServer({
                  serverId: srv.server_id,
                  address: meta?.address ?? 'localhost',
                  port: srv.server_port,
                  nickname: settings.account.nickname,
                  uniqueId: settings.account.uniqueId,
                });
              }
            }
          }}
          onContextMenu={(e) => handleContextMenu(e, srv)}
          title={`${srv.server_name} (${meta?.address ?? 'localhost'}:${srv.server_port})${
            isConnected ? ' — Connected' : ' — Double-click to connect'
          }`}
          className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-semibold transition-all cursor-pointer relative ${
            isSelected
              ? 'bg-gradient-to-br from-[#4C8DFF] to-[#2F6FE0] text-white shadow-md'
              : isConnected
              ? 'bg-[#38C77B]/18 text-[#38C77B] border border-[#38C77B]/40 hover:bg-[#38C77B]/25'
              : 'bg-[var(--ts-bg-panel)] text-[var(--ts-text-primary)] border border-[var(--ts-border)] hover:border-[#4C8DFF]/60 hover:bg-[var(--ts-hover)]'
          }`}
        >
          {initials || <Server className="w-4 h-4" />}
          {meta?.is_favorite && (
            <Star className="w-2.5 h-2.5 text-[#F5B942] fill-[#F5B942] absolute -top-0.5 -right-0.5" />
          )}
        </button>
      </div>
    );
  };

  return (
    <aside className="w-14 shrink-0 flex flex-col items-center py-2.5 gap-2 border-r border-[var(--ts-border)] bg-[var(--ts-bg-sidebar)] select-none">
      {/* Home */}
      <div className="relative w-full flex justify-center">
        {activeViewMode === 'home' && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-[#4C8DFF]" />
        )}
        <button
          type="button"
          onClick={() => setActiveViewMode('home')}
          title="Home Screen"
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
            activeViewMode === 'home'
              ? 'bg-gradient-to-br from-[#4C8DFF] to-[#2F6FE0] text-white shadow-md'
              : 'bg-[var(--ts-bg-panel)] text-[var(--ts-text-secondary)] border border-[var(--ts-border)] hover:text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/50'
          }`}
        >
          <Home className="w-4 h-4" />
        </button>
      </div>

      <div className="w-6 border-t border-[var(--ts-border)] my-0.5" />

      {/* Server List */}
      <div className="flex-1 w-full overflow-y-auto flex flex-col items-center gap-2 py-0.5">
        {favoriteServers.map(renderServerButton)}
        {favoriteServers.length > 0 && otherServers.length > 0 && (
          <div className="w-5 border-t border-[var(--ts-border)] my-0.5" />
        )}
        {otherServers.map(renderServerButton)}
      </div>

      <div className="w-6 border-t border-[var(--ts-border)] my-0.5" />

      {/* Bottom Actions: Join, Create Server, Admin Analytics */}
      <button
        type="button"
        onClick={() => setActiveModal({ type: 'connect' })}
        title="Join / Connect to Server (Ctrl+S)"
        aria-label="Connect to Server"
        className="w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--ts-bg-panel)] border border-[var(--ts-border)] text-[#4C8DFF] hover:bg-[#4C8DFF]/15 hover:border-[#4C8DFF]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF] transition-colors cursor-pointer"
      >
        <PlugZap className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={() => setActiveModal({ type: 'server', mode: 'create' })}
        title="Create Virtual Server"
        aria-label="Create Virtual Server"
        className="w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--ts-bg-panel)] border border-[var(--ts-border)] text-[#38C77B] hover:bg-[#38C77B]/15 hover:border-[#38C77B]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38C77B] transition-colors cursor-pointer"
      >
        <Plus className="w-4 h-4" />
      </button>

      <div className="relative w-full flex justify-center">
        {activeViewMode === 'analytics' && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-[#4C8DFF]" />
        )}
        <button
          type="button"
          onClick={() => setActiveViewMode('analytics')}
          title="Server & Session Analytics (db_teamspeak_voip)"
          aria-label="Server Analytics"
          className={`w-10 h-10 rounded-xl flex items-center justify-center border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF] transition-colors cursor-pointer ${
            activeViewMode === 'analytics'
              ? 'bg-gradient-to-br from-[#4C8DFF] to-[#2F6FE0] border-[#4C8DFF] text-white shadow-md'
              : 'bg-[var(--ts-bg-panel)] border-[var(--ts-border)] text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/50'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
