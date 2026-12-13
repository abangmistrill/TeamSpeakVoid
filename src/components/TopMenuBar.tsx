import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Headphones,
  Maximize2,
  Minimize2,
  Moon,
  PanelRight,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useVoipStore } from '../hooks/useVoipStore';

type MenuKey = 'connections' | 'server' | 'channel' | 'tools' | 'settings' | 'help' | null;

export const TopMenuBar: React.FC<{
  showMembers?: boolean;
  onToggleMembers?: () => void;
}> = ({ showMembers, onToggleMembers }) => {
  const {
    connectedServerId,
    selectedServerId,
    selectedChannelId,
    currentChannelId,
    activeViewMode,
    db,
    connectionState,
    settings,
    updateSettings,
    systemLogs,
    searchQuery,
    setSearchQuery,
    setActiveModal,
    setActiveViewMode,
    disconnectFromServer,
    leaveVoiceChannel,
    addToast,
  } = useVoipStore();

  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [maximized, setMaximized] = useState(true);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const targetServerId = connectedServerId ?? selectedServerId ?? db.virtual_server[0]?.server_id ?? 1;
  const activeChannelId = currentChannelId ?? selectedChannelId ?? db.channel.find((c) => c.server_id === targetServerId)?.channel_id;

  const menuItems: { key: Exclude<MenuKey, null>; label: string }[] = [
    { key: 'connections', label: 'Connections' },
    { key: 'server', label: 'Server' },
    { key: 'channel', label: 'Channel' },
    { key: 'tools', label: 'Tools' },
    { key: 'settings', label: 'Settings' },
    { key: 'help', label: 'Help' },
  ];

  const renderDropdown = (key: Exclude<MenuKey, null>) => {
    if (openMenu !== key) return null;
    const close = () => setOpenMenu(null);

    const Item: React.FC<{
      label: string;
      shortcut?: string;
      disabled?: boolean;
      danger?: boolean;
      onClick: () => void;
    }> = ({ label, shortcut, disabled, danger, onClick }) => (
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) {
            onClick();
            close();
          }
        }}
        className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between gap-4 transition-colors ${
          disabled
            ? 'opacity-40 cursor-not-allowed'
            : danger
            ? 'text-[#E45B65] hover:bg-[#E45B65]/12 cursor-pointer'
            : 'text-[var(--ts-text-primary)] hover:bg-[var(--ts-hover)] cursor-pointer'
        }`}
      >
        <span className="whitespace-nowrap">{label}</span>
        {shortcut && (
          <span className="text-[10px] text-[var(--ts-text-secondary)] font-mono-data">
            {shortcut}
          </span>
        )}
      </button>
    );

    return (
      <div className="absolute left-0 top-full mt-1 min-w-[215px] py-1.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] shadow-2xl z-50">
        {key === 'connections' && (
          <>
            <Item
              label="Connect to Server..."
              shortcut="Ctrl+S"
              onClick={() => setActiveModal({ type: 'connect', prefillServerId: targetServerId })}
            />
            <Item
              label="Disconnect from Server"
              disabled={!connectedServerId}
              danger
              onClick={() => disconnectFromServer('DISCONNECT')}
            />
            <div className="my-1 border-t border-[var(--ts-border)]" />
            <Item
              label="Home Screen"
              onClick={() => setActiveViewMode('home')}
            />
            <Item
              label="Connection History"
              onClick={() => setActiveModal({ type: 'sessions' })}
            />
          </>
        )}

        {key === 'server' && (
          <>
            <Item
              label="Create Virtual Server..."
              onClick={() => setActiveModal({ type: 'server', mode: 'create' })}
            />
            <Item
              label="Edit Server Settings..."
              onClick={() => setActiveModal({ type: 'server', mode: 'edit', serverId: targetServerId })}
            />
            <Item
              label="Server Information"
              onClick={() => setActiveModal({ type: 'serverInfo', serverId: targetServerId })}
            />
            <div className="my-1 border-t border-[var(--ts-border)]" />
            <Item
              label="Server Groups & Permissions"
              onClick={() => setActiveModal({ type: 'permissions', serverId: targetServerId })}
            />
            <Item
              label="Ban List"
              onClick={() => setActiveModal({ type: 'bans', serverId: targetServerId })}
            />
          </>
        )}

        {key === 'channel' && (
          <>
            <Item
              label="Create Channel..."
              onClick={() =>
                setActiveModal({
                  type: 'channel',
                  mode: 'create',
                  serverId: targetServerId,
                  parentChannelId: null,
                })
              }
            />
            <Item
              label="Create Sub-Channel..."
              disabled={!activeChannelId}
              onClick={() => {
                if (activeChannelId) {
                  setActiveModal({
                    type: 'channel',
                    mode: 'create',
                    serverId: targetServerId,
                    parentChannelId: activeChannelId,
                  });
                }
              }}
            />
            <Item
              label="Edit Selected Channel..."
              disabled={!activeChannelId}
              onClick={() => {
                if (activeChannelId) {
                  setActiveModal({
                    type: 'channel',
                    mode: 'edit',
                    serverId: targetServerId,
                    channelId: activeChannelId,
                  });
                }
              }}
            />
            <div className="my-1 border-t border-[var(--ts-border)]" />
            <Item
              label="Channel File Browser"
              disabled={!activeChannelId}
              onClick={() => {
                if (activeChannelId) setActiveModal({ type: 'files', channelId: activeChannelId });
              }}
            />
            <Item
              label="Leave Voice Channel"
              disabled={!currentChannelId}
              onClick={() => leaveVoiceChannel()}
            />
          </>
        )}

        {key === 'tools' && (
          <>
            <Item
              label="File Browser"
              disabled={!activeChannelId}
              onClick={() => {
                if (activeChannelId) setActiveModal({ type: 'files', channelId: activeChannelId });
              }}
            />
            <Item
              label="Server Groups & Permissions"
              onClick={() => setActiveModal({ type: 'permissions', serverId: targetServerId })}
            />
            <Item
              label="Ban Management"
              onClick={() => setActiveModal({ type: 'bans', serverId: targetServerId })}
            />
            <Item
              label="Session History Log"
              onClick={() => setActiveModal({ type: 'sessions', serverId: targetServerId })}
            />
            <div className="my-1 border-t border-[var(--ts-border)]" />
            <Item
              label="Server Analytics"
              onClick={() => setActiveViewMode('analytics')}
            />
          </>
        )}

        {key === 'settings' && (
          <>
            <Item
              label="Audio & Capture Devices"
              onClick={() => setActiveModal({ type: 'settings', tab: 'audio' })}
            />
            <Item
              label="Appearance & Scale"
              onClick={() => setActiveModal({ type: 'settings', tab: 'appearance' })}
            />
            <Item
              label="Notifications"
              onClick={() => setActiveModal({ type: 'settings', tab: 'notifications' })}
            />
            <Item
              label="Account & RSA Identity"
              onClick={() => setActiveModal({ type: 'settings', tab: 'account' })}
            />
          </>
        )}

        {key === 'help' && (
          <>
            <Item
              label="Shortcuts & Architecture Guide"
              onClick={() => setActiveModal({ type: 'help' })}
            />
            <Item
              label="Database Schema Overview (db_teamspeak_voip)"
              onClick={() => setActiveModal({ type: 'help' })}
            />
          </>
        )}
      </div>
    );
  };

  return (
    <header
      ref={menuRef}
      className="h-10 shrink-0 px-3 flex items-center justify-between gap-4 border-b border-[var(--ts-border)] bg-[var(--ts-bg-sidebar)] select-none z-30"
    >
      {/* Left: Logo + Title + Desktop Menu */}
      <div className="flex items-center gap-4 min-w-0">
        <button
          type="button"
          onClick={() => setActiveViewMode('home')}
          className="flex items-center gap-2 shrink-0 cursor-pointer group"
          title="TeamSpeak VoIP System Home"
        >
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-[#4C8DFF] to-[#2D6CDF] flex items-center justify-center shadow-sm">
            <Headphones className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-xs font-semibold tracking-tight text-[var(--ts-text-primary)] whitespace-nowrap">
            TeamSpeak VoIP System
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-0.5">
          {menuItems.map((m) => (
            <div key={m.key} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setOpenMenu((prev) => (prev === m.key ? null : m.key));
                }}
                className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  openMenu === m.key
                    ? 'bg-[var(--ts-selected)] text-[#4C8DFF]'
                    : 'text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:bg-[var(--ts-hover)]'
                }`}
              >
                {m.label}
              </button>
              {renderDropdown(m.key)}
            </div>
          ))}
        </nav>
      </div>

      {/* Right: Search + Theme + Members + Notifications + Settings + Window Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="relative hidden sm:flex items-center mr-1">
          <Search className="w-3.5 h-3.5 text-[var(--ts-text-secondary)] absolute left-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search channels, users..."
            className="h-7 w-44 lg:w-56 pl-8 pr-7 text-xs rounded-md border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)] placeholder:text-[var(--ts-text-secondary)] focus:outline-none focus:border-[#4C8DFF]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Toggle Right Members Panel (Desktop Server View) */}
        {activeViewMode === 'server' && onToggleMembers && (
          <button
            type="button"
            onClick={onToggleMembers}
            className={`hidden xl:flex w-7 h-7 rounded-md items-center justify-center border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF] cursor-pointer ${
              showMembers
                ? 'border-[#4C8DFF]/40 bg-[#4C8DFF]/12 text-[#4C8DFF]'
                : 'border-transparent text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:bg-[var(--ts-hover)]'
            }`}
            title={showMembers ? 'Hide Members Panel' : 'Show Members Panel'}
            aria-label="Toggle Members Panel"
          >
            <PanelRight className="w-3.5 h-3.5" />
          </button>
        )}

        {/* Quick Theme Switcher */}
        <button
          type="button"
          onClick={() =>
            updateSettings((prev) => ({
              ...prev,
              appearance: {
                ...prev.appearance,
                theme: prev.appearance.theme === 'dark' ? 'light' : 'dark',
              },
            }))
          }
          className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:bg-[var(--ts-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF] transition-colors cursor-pointer"
          title={settings.appearance.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle Theme"
        >
          {settings.appearance.theme === 'dark' ? (
            <Sun className="w-3.5 h-3.5" />
          ) : (
            <Moon className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              setNotifOpen((prev) => !prev);
            }}
            className={`relative w-7 h-7 rounded-md flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF] cursor-pointer ${
              notifOpen
                ? 'bg-[var(--ts-selected)] text-[#4C8DFF]'
                : 'text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:bg-[var(--ts-hover)]'
            }`}
            title="Activity Notifications"
            aria-label="Notifications"
          >
            <Bell className="w-3.5 h-3.5" />
            {systemLogs.length > 0 && (
              <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#4C8DFF]" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-80 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] shadow-2xl z-50 overflow-hidden">
              <div className="px-3 py-2 border-b border-[var(--ts-border)] flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--ts-text-primary)]">
                  Recent Client Events
                </span>
                <span className="text-[11px] text-[var(--ts-text-secondary)] font-mono-data">
                  {connectionState}
                </span>
              </div>
              <div className="max-h-60 overflow-y-auto divide-y divide-[var(--ts-border)]">
                {systemLogs.slice(-8).reverse().map((log) => (
                  <div key={log.id} className="px-3 py-2 text-xs flex items-start justify-between gap-2">
                    <span className="text-[var(--ts-text-primary)] leading-snug">{log.text}</span>
                    <span className="text-[10px] text-[var(--ts-text-secondary)] font-mono-data shrink-0">
                      {log.timestamp}
                    </span>
                  </div>
                ))}
                {systemLogs.length === 0 && (
                  <div className="px-3 py-6 text-center text-xs text-[var(--ts-text-secondary)]">
                    No client events logged yet.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setActiveModal({ type: 'settings', tab: 'audio' })}
          className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:bg-[var(--ts-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF] transition-colors cursor-pointer"
          title="Application Settings"
          aria-label="Settings"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>

        {/* Simulated Desktop Window Controls */}
        <div className="hidden lg:flex items-center gap-0.5 pl-1.5 ml-1 border-l border-[var(--ts-border)]">
          <button
            type="button"
            onClick={() => addToast('Window Minimized', 'Simulated desktop minimize to tray.', 'info')}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:bg-[var(--ts-hover)] cursor-pointer"
            title="Minimize"
            aria-label="Minimize window"
          >
            <Minimize2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => {
              setMaximized((m) => !m);
              addToast(
                maximized ? 'Window Restored' : 'Window Maximized',
                'Desktop viewport layout updated.',
                'info'
              );
            }}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:bg-[var(--ts-hover)] cursor-pointer"
            title="Maximize / Restore"
            aria-label="Toggle maximize"
          >
            <Maximize2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (connectedServerId) {
                disconnectFromServer('DISCONNECT');
              } else {
                setActiveViewMode('home');
              }
            }}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--ts-text-secondary)] hover:text-[#E45B65] hover:bg-[#E45B65]/12 cursor-pointer"
            title="Disconnect & Return Home"
            aria-label="Close session"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
