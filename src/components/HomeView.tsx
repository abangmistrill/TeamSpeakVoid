import React from 'react';
import {
  BarChart3,
  ChevronRight,
  Clock,
  Headphones,
  Info,
  Lock,
  Pencil,
  PlugZap,
  Plus,
  Server,
  Settings,
  Shield,
  Star,
} from 'lucide-react';
import { useVoipStore } from '../hooks/useVoipStore';
import { getServerOnlineClients } from '../utils/databaseEngine';

export const HomeView: React.FC = () => {
  const {
    db,
    serverMeta,
    connectedServerId,
    settings,
    setActiveModal,
    setSelectedServerId,
    setActiveViewMode,
    toggleServerFavorite,
    connectToServer,
  } = useVoipStore();

  const favoriteServers = db.virtual_server.filter((s) => serverMeta[s.server_id]?.is_favorite);
  const recentSessions = [...db.client_session]
    .sort((a, b) => b.connect_time.localeCompare(a.connect_time))
    .slice(0, 6);

  const handleQuickConnect = (serverId: number) => {
    const srv = db.virtual_server.find((s) => s.server_id === serverId);
    if (!srv) return;
    if (srv.server_password) {
      setActiveModal({ type: 'connect', prefillServerId: srv.server_id });
      return;
    }
    const meta = serverMeta[srv.server_id];
    connectToServer({
      serverId: srv.server_id,
      address: meta?.address ?? 'localhost',
      port: srv.server_port,
      nickname: settings.account.nickname,
      uniqueId: settings.account.uniqueId,
    });
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-[var(--ts-bg-main)]">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Welcome Banner */}
        <div className="rounded-xl border border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#4C8DFF] to-[#2F6FE0] flex items-center justify-center">
                <Headphones className="w-4 h-4 text-white" />
              </div>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--ts-text-primary)]">
                Welcome to TeamSpeak VoIP System
              </h1>
            </div>
            <p className="text-xs text-[var(--ts-text-secondary)] max-w-2xl leading-relaxed">
              Signed in with RSA Identity <span className="font-mono-data text-[var(--ts-text-primary)]">{settings.account.uniqueId}</span> as{' '}
              <span className="font-medium text-[var(--ts-text-primary)]">{settings.account.nickname}</span>. Connect to a saved virtual server below or join by address and port.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveModal({ type: 'connect', prefillServerId: 1 })}
              className="px-4 py-2 rounded-lg bg-[#4C8DFF] hover:bg-[#3A7DF0] text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <PlugZap className="w-3.5 h-3.5" />
              <span>Connect to Server</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveModal({ type: 'server', mode: 'create' })}
              className="px-3.5 py-2 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#4C8DFF]/60 text-[var(--ts-text-primary)] text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Server</span>
            </button>
          </div>
        </div>

        {/* Saved & Favorite Servers */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ts-text-secondary)]">
              Saved & Favorite Servers ({db.virtual_server.length})
            </h2>
            <span className="text-[11px] text-[var(--ts-text-secondary)]">
              Favorites: {favoriteServers.length}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {db.virtual_server.map((srv) => {
              const meta = serverMeta[srv.server_id];
              const onlineCount = getServerOnlineClients(db, srv.server_id).length;
              const isConnected = connectedServerId === srv.server_id;
              const channelCount = db.channel.filter((c) => c.server_id === srv.server_id).length;

              return (
                <div
                  key={srv.server_id}
                  className={`rounded-xl border p-4 bg-[var(--ts-bg-secondary)] transition-colors flex flex-col justify-between gap-3 ${
                    isConnected
                      ? 'border-[#38C77B]/60'
                      : 'border-[var(--ts-border)] hover:border-[#4C8DFF]/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Server className="w-4 h-4 text-[#4C8DFF] shrink-0" />
                        <h3 className="text-sm font-semibold text-[var(--ts-text-primary)] truncate">
                          {srv.server_name}
                        </h3>
                        {srv.server_password && (
                          <span title="Password protected" className="shrink-0">
                            <Lock className="w-3.5 h-3.5 text-[#F5B942]" />
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--ts-text-secondary)] mt-1 font-mono-data">
                        {meta?.address ?? 'localhost'}:{srv.server_port} · {channelCount} channels ·{' '}
                        {onlineCount}/{srv.max_clients} online
                      </div>
                      {meta?.description && (
                        <p className="text-xs text-[var(--ts-text-secondary)] mt-2 line-clamp-2">
                          {meta.description}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleServerFavorite(srv.server_id)}
                      className="p-1.5 rounded hover:bg-[var(--ts-hover)] cursor-pointer shrink-0"
                      title={meta?.is_favorite ? 'Remove favorite' : 'Add to favorites'}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          meta?.is_favorite
                            ? 'text-[#F5B942] fill-[#F5B942]'
                            : 'text-[var(--ts-text-secondary)]'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[var(--ts-border)]">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedServerId(srv.server_id);
                          setActiveViewMode('server');
                        }}
                        className="h-8 px-2.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#4C8DFF]/50 text-xs text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] whitespace-nowrap transition-colors cursor-pointer"
                      >
                        Browse Channels
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveModal({ type: 'serverInfo', serverId: srv.server_id })}
                        className="w-8 h-8 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#4C8DFF]/50 text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] flex items-center justify-center transition-colors cursor-pointer"
                        title="Server Info"
                        aria-label={`Server Info for ${srv.server_name}`}
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveModal({ type: 'server', mode: 'edit', serverId: srv.server_id })
                        }
                        className="w-8 h-8 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#4C8DFF]/50 text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] flex items-center justify-center transition-colors cursor-pointer"
                        title="Edit Server"
                        aria-label={`Edit ${srv.server_name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {isConnected ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedServerId(srv.server_id);
                          setActiveViewMode('server');
                        }}
                        className="h-8 px-3 rounded-lg border border-[#38C77B]/40 bg-[#38C77B]/15 hover:bg-[#38C77B]/25 text-[#38C77B] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
                      >
                        Open Channel
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleQuickConnect(srv.server_id)}
                        className="h-8 px-3.5 rounded-lg bg-[#4C8DFF] hover:bg-[#3A7DF0] text-white text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
                      >
                        Connect
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bottom 2-Column: Recent Activity & Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Recent Connection History */}
          <div className="lg:col-span-2 rounded-xl border border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--ts-border)] flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ts-text-primary)]">
                <Clock className="w-3.5 h-3.5 text-[#4C8DFF]" />
                <span>Recent Connection History</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal({ type: 'sessions' })}
                className="text-xs text-[#4C8DFF] hover:underline cursor-pointer"
              >
                View All ({db.client_session.length})
              </button>
            </div>

            <div className="divide-y divide-[var(--ts-border)]">
              {recentSessions.map((ses) => {
                const cl = db.client.find((c) => c.client_id === ses.client_id);
                const srv = db.virtual_server.find((s) => s.server_id === ses.server_id);
                const statusColor =
                  ses.connection_result === 'SUCCESS'
                    ? 'text-[#38C77B]'
                    : ses.connection_result === 'REJECTED_BAN'
                    ? 'text-[#E45B65]'
                    : 'text-[#F5B942]';

                return (
                  <div
                    key={ses.session_id}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-[var(--ts-text-primary)]">
                        {cl?.nickname ?? `Client #${ses.client_id}`}
                      </span>
                      <span className="text-[var(--ts-text-secondary)]">
                        {' '}
                        → {srv?.server_name ?? `Server #${ses.server_id}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 font-mono-data text-[11px]">
                      <span className={statusColor}>{ses.connection_result}</span>
                      <span className="text-[var(--ts-text-secondary)]">{ses.connect_time}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="rounded-xl border border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] p-4 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ts-text-secondary)] mb-1">
              Quick Actions
            </h3>
            <button
              type="button"
              onClick={() => setActiveModal({ type: 'settings', tab: 'audio' })}
              className="w-full px-3 py-2.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#4C8DFF]/60 text-left text-xs flex items-center justify-between gap-2.5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Settings className="w-4 h-4 text-[#4C8DFF] shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium text-[var(--ts-text-primary)]">Audio & Push-to-Talk</div>
                  <div className="text-[11px] text-[var(--ts-text-secondary)] truncate">
                    Mode: {settings.audio.activationMode} [{settings.audio.pttKey}]
                  </div>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-[var(--ts-text-secondary)] group-hover:text-[var(--ts-text-primary)] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setActiveModal({ type: 'permissions', serverId: 1 })}
              className="w-full px-3 py-2.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#4C8DFF]/60 text-left text-xs flex items-center justify-between gap-2.5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Shield className="w-4 h-4 text-[#F5B942] shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium text-[var(--ts-text-primary)]">Server Permissions</div>
                  <div className="text-[11px] text-[var(--ts-text-secondary)] truncate">
                    RBAC groups & talk power rules
                  </div>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-[var(--ts-text-secondary)] group-hover:text-[var(--ts-text-primary)] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setActiveModal({ type: 'sessions' })}
              className="w-full px-3 py-2.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#4C8DFF]/60 text-left text-xs flex items-center justify-between gap-2.5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Clock className="w-4 h-4 text-[#68B9FF] shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium text-[var(--ts-text-primary)]">Session Logs</div>
                  <div className="text-[11px] text-[var(--ts-text-secondary)] truncate">
                    Inspect {db.client_session.length} recorded client sessions
                  </div>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-[var(--ts-text-secondary)] group-hover:text-[var(--ts-text-primary)] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setActiveViewMode('analytics')}
              className="w-full px-3 py-2.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#4C8DFF]/60 text-left text-xs flex items-center justify-between gap-2.5 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <BarChart3 className="w-4 h-4 text-[#38C77B] shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium text-[var(--ts-text-primary)]">Server Analytics</div>
                  <div className="text-[11px] text-[var(--ts-text-secondary)] truncate">
                    Diagrams & Q12–Q23 analytics tables
                  </div>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-[var(--ts-text-secondary)] group-hover:text-[var(--ts-text-primary)] shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
