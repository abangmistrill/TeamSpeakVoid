import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { INITIAL_DATABASE, INITIAL_SERVER_BOOKMARKS } from '../data/seedDatabase';
import {
  ActiveModalType,
  AppSettings,
  Channel,
  ChannelFile,
  Client,
  ClientAudioState,
  ClientConnectionState,
  ContextMenuState,
  DatabaseState,
  DisconnectReason,
  GroupType,
  MediaType,
  ServerBookmarkMeta,
  SystemLogEntry,
  ToastItem,
  VirtualServer,
} from '../types/teamspeak';
import { formatSqlDateTime, simulateAuthenticateClient } from '../utils/databaseEngine';
import {
  canBanClient,
  canCreateChannel,
  canDeleteFile,
  canKickClient,
  canManagePermissions,
  canMuteOrMove,
  canSpeakInChannel,
  canUploadFile,
  getClientTalkPower,
  getEffectivePermission,
} from '../utils/permissions';

const STORAGE_KEY_DB = 'ts_voip_db_v1';
const STORAGE_KEY_META = 'ts_voip_server_meta_v1';
const STORAGE_KEY_SETTINGS = 'ts_voip_settings_v1';
const STORAGE_KEY_CHANNEL_PASSWORDS = 'ts_voip_channel_passwords_v1';

const DEFAULT_SETTINGS: AppSettings = {
  appearance: {
    theme: 'dark',
    accentColor: '#4C8DFF',
    uiScale: 1,
  },
  audio: {
    inputDevice: 'Default — Studio Condenser Mic (USB)',
    outputDevice: 'Default — Open-Back Headphones',
    micVolume: 85,
    speakerVolume: 80,
    activationMode: 'PTT',
    pttKey: 'Space',
    vadThreshold: 32,
    noiseReduction: true,
    echoCancellation: true,
  },
  notifications: {
    messageNotifications: true,
    connectionNotifications: true,
    soundNotifications: true,
  },
  account: {
    nickname: 'Andi',
    avatarColor: '#4C8DFF',
    uniqueId: 'uid_rsi_andi_001',
    ipAddress: '114.122.10.21',
  },
};

export interface ConnectParams {
  serverId?: number;
  address: string;
  port: number;
  nickname: string;
  password?: string;
  uniqueId: string;
}

interface VoipContextValue {
  db: DatabaseState;
  serverMeta: Record<number, ServerBookmarkMeta>;
  channelPasswords: Record<number, string>;
  settings: AppSettings;
  connectionState: ClientConnectionState;
  connectedServerId: number | null;
  selectedServerId: number | null;
  activeViewMode: 'home' | 'server' | 'analytics';
  currentClientId: number | null;
  currentChannelId: number | null;
  selectedChannelId: number | null;
  audioState: Record<number, ClientAudioState>;
  micLevel: number;
  pttPressed: boolean;
  whisperTargetId: number | null;
  systemLogs: SystemLogEntry[];
  toasts: ToastItem[];
  activeModal: ActiveModalType;
  contextMenu: ContextMenuState | null;
  searchQuery: string;

  // Navigation & UI
  setSearchQuery: (q: string) => void;
  setActiveViewMode: (mode: 'home' | 'server' | 'analytics') => void;
  setSelectedServerId: (serverId: number | null) => void;
  setSelectedChannelId: (channelId: number | null) => void;
  setActiveModal: (modal: ActiveModalType) => void;
  openContextMenu: (x: number, y: number, items: ContextMenuState['items']) => void;
  closeContextMenu: () => void;
  addToast: (title: string, message?: string, variant?: ToastItem['variant']) => void;
  dismissToast: (id: string) => void;

  // Connection lifecycle (UC-TS-01)
  connectToServer: (
    params: ConnectParams,
    onStep?: (step: string) => void
  ) => Promise<{ ok: boolean; error?: string }>;
  disconnectFromServer: (reason?: DisconnectReason) => void;
  joinVoiceChannel: (channelId: number, passwordAttempt?: string) => boolean;
  leaveVoiceChannel: () => void;

  // Audio controls (UC-TS-03)
  toggleMicMute: () => void;
  toggleDeafen: () => void;
  setPttPressed: (pressed: boolean) => void;
  setWhisperTargetId: (clientId: number | null) => void;
  updateSettings: (updater: (prev: AppSettings) => AppSettings) => void;

  // Server CRUD
  createServer: (input: {
    server_name: string;
    server_port: number;
    max_clients: number;
    server_password: string | null;
    address: string;
    description: string;
    is_favorite: boolean;
  }) => { ok: boolean; error?: string; server?: VirtualServer };
  updateServer: (
    serverId: number,
    input: Partial<VirtualServer> & { address?: string; description?: string; is_favorite?: boolean }
  ) => { ok: boolean; error?: string };
  deleteServer: (serverId: number) => void;
  toggleServerFavorite: (serverId: number) => void;

  // Channel CRUD (UC-TS-02)
  createChannel: (input: {
    server_id: number;
    parent_channel_id: number | null;
    channel_name: string;
    channel_topic: string;
    codec: 4 | 5;
    codec_quality: number;
    max_clients: number;
    needed_talk_power: number;
    channel_password?: string;
  }) => { ok: boolean; error?: string; channel?: Channel };
  updateChannel: (
    channelId: number,
    input: Partial<Channel> & { channel_password?: string }
  ) => { ok: boolean; error?: string };
  deleteChannel: (channelId: number) => void;

  // Chat & File Browser (UC-TS-04)
  sendChatMessage: (channelId: number, text: string) => void;
  uploadChannelFile: (
    channelId: number,
    fileName: string,
    fileSize: number,
    mediaType: MediaType
  ) => { ok: boolean; error?: string };
  deleteChannelFile: (fileId: number) => void;

  // Member actions & Moderation
  muteClientByMod: (targetClientId: number) => void;
  moveClientToChannel: (targetClientId: number, channelId: number) => void;
  kickClient: (targetClientId: number) => void;
  banClient: (targetClientId: number, reason: string) => void;

  // Ban Rules
  addBanRule: (
    serverId: number,
    input: { client_unique_id: string | null; ip_address: string | null; reason: string }
  ) => { ok: boolean; error?: string };
  removeBanRule: (banId: number) => void;

  // Permissions & Groups (UC-TS-05)
  createGroup: (serverId: number, groupName: string, groupType: GroupType) => { ok: boolean; error?: string };
  renameGroup: (groupId: number, newName: string) => { ok: boolean; error?: string };
  deleteGroup: (groupId: number) => void;
  toggleGroupMember: (groupId: number, clientId: number) => void;
  setGroupPermissionValue: (groupId: number, permName: string, permValue: number) => { ok: boolean; error?: string };
  setClientPermissionOverride: (clientId: number, permName: string, permValue: number) => { ok: boolean; error?: string };
  removeClientPermissionOverride: (clientId: number, permName: string) => void;

  // Reset seed data
  resetDatabaseToSeed: () => void;
}

const VoipContext = createContext<VoipContextValue | null>(null);

function deduplicateByNumericId<T>(items: T[], getId: (item: T) => number, setId: (item: T, nextId: number) => T): T[] {
  const seen = new Set<number>();
  let maxId = items.reduce((m, item) => Math.max(m, getId(item)), 0);
  return items.map((item) => {
    const id = getId(item);
    if (!seen.has(id)) {
      seen.add(id);
      return item;
    }
    maxId += 1;
    seen.add(maxId);
    return setId(item, maxId);
  });
}

function sanitizeDatabase(db: DatabaseState): DatabaseState {
  if (!db || !Array.isArray(db.client_session)) return INITIAL_DATABASE;
  return {
    ...db,
    virtual_server: deduplicateByNumericId(
      db.virtual_server ?? INITIAL_DATABASE.virtual_server,
      (s) => s.server_id,
      (s, id) => ({ ...s, server_id: id })
    ),
    channel: deduplicateByNumericId(
      db.channel ?? INITIAL_DATABASE.channel,
      (c) => c.channel_id,
      (c, id) => ({ ...c, channel_id: id })
    ),
    client: deduplicateByNumericId(
      db.client ?? INITIAL_DATABASE.client,
      (c) => c.client_id,
      (c, id) => ({ ...c, client_id: id })
    ),
    server_group: deduplicateByNumericId(
      db.server_group ?? INITIAL_DATABASE.server_group,
      (g) => g.group_id,
      (g, id) => ({ ...g, group_id: id })
    ),
    group_permission: deduplicateByNumericId(
      db.group_permission ?? INITIAL_DATABASE.group_permission,
      (p) => p.permission_id,
      (p, id) => ({ ...p, permission_id: id })
    ),
    ban_rule: deduplicateByNumericId(
      db.ban_rule ?? INITIAL_DATABASE.ban_rule,
      (b) => b.ban_id,
      (b, id) => ({ ...b, ban_id: id })
    ),
    channel_file: deduplicateByNumericId(
      db.channel_file ?? INITIAL_DATABASE.channel_file,
      (f) => f.file_id,
      (f, id) => ({ ...f, file_id: id })
    ),
    client_session: deduplicateByNumericId(
      db.client_session ?? INITIAL_DATABASE.client_session,
      (s) => s.session_id,
      (s, id) => ({ ...s, session_id: id })
    ),
    chat_message: deduplicateByNumericId(
      db.chat_message ?? INITIAL_DATABASE.chat_message,
      (m) => m.message_id,
      (m, id) => ({ ...m, message_id: id })
    ),
  };
}

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const VoipProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<DatabaseState>(() =>
    sanitizeDatabase(safeLoad(STORAGE_KEY_DB, INITIAL_DATABASE))
  );
  const dbRef = useRef<DatabaseState>(db);
  dbRef.current = db;
  const isConnectingRef = useRef<boolean>(false);
  const [serverMeta, setServerMeta] = useState<Record<number, ServerBookmarkMeta>>(() =>
    safeLoad(STORAGE_KEY_META, INITIAL_SERVER_BOOKMARKS)
  );
  const [channelPasswords, setChannelPasswords] = useState<Record<number, string>>(() =>
    safeLoad(STORAGE_KEY_CHANNEL_PASSWORDS, { 8: '' })
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    safeLoad(STORAGE_KEY_SETTINGS, DEFAULT_SETTINGS)
  );

  // Runtime connection state (starts connected to Server 1 OR home — wait: let's inspect UX!
  // Prompt Sec 21 says: "When the user has not connected to a server, show a realistic TeamSpeak welcome/home screen."
  // Wait: let's start in Home screen ('Disconnected') OR allow instant 1-click connect, AND keep the 5 online peers in RSI TeamSpeak visible when you preview or connect!
  // Let's check: when disconnected, the user sees the Home Screen with RSI TeamSpeak, Gaming Community, Study Group, Private Server ready to connect in 1 click, AND can browse saved servers in the left rail!)
  const [connectionState, setConnectionState] = useState<ClientConnectionState>('Disconnected');
  const [connectedServerId, setConnectedServerId] = useState<number | null>(null);
  const [selectedServerId, setSelectedServerId] = useState<number | null>(1);
  const [activeViewMode, setActiveViewMode] = useState<'home' | 'server' | 'analytics'>('home');
  const [currentClientId, setCurrentClientId] = useState<number | null>(null);
  const [currentChannelId, setCurrentChannelId] = useState<number | null>(null);
  const [selectedChannelId, setSelectedChannelId] = useState<number | null>(2);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);

  const [audioState, setAudioState] = useState<Record<number, ClientAudioState>>({
    1: { micMuted: false, deafened: false, speaking: false, awayMessage: null },
    2: { micMuted: false, deafened: false, speaking: true, awayMessage: null },
    3: { micMuted: false, deafened: false, speaking: false, awayMessage: null },
    5: { micMuted: true, deafened: false, speaking: false, awayMessage: null },
    12: { micMuted: false, deafened: false, speaking: false, awayMessage: null },
    101: { micMuted: false, deafened: false, speaking: true, awayMessage: null },
    102: { micMuted: false, deafened: false, speaking: false, awayMessage: null },
    201: { micMuted: false, deafened: false, speaking: false, awayMessage: null },
  });

  const [micLevel, setMicLevel] = useState<number>(0);
  const [pttPressed, setPttPressed] = useState<boolean>(false);
  const [whisperTargetId, setWhisperTargetId] = useState<number | null>(null);
  const [systemLogs, setSystemLogs] = useState<SystemLogEntry[]>([
    {
      id: 'init-1',
      channel_id: 2,
      server_id: 1,
      text: 'Budi joined channel "Ruang Diskusi"',
      timestamp: '19:05:00',
      kind: 'join',
    },
    {
      id: 'init-2',
      channel_id: 6,
      server_id: 1,
      text: 'Citra switched to "Belajar Basis Data"',
      timestamp: '19:10:00',
      kind: 'join',
    },
  ]);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Persist DB & settings
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_DB, JSON.stringify(db));
    } catch {
      // ignore storage quota errors
    }
  }, [db]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_META, JSON.stringify(serverMeta));
    } catch {}
  }, [serverMeta]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CHANNEL_PASSWORDS, JSON.stringify(channelPasswords));
    } catch {}
  }, [channelPasswords]);

  // Apply Dark/Light theme & UI scale to documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (settings.appearance.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.setProperty('--ts-accent', settings.appearance.accentColor);
    root.style.fontSize = `${Math.round(16 * settings.appearance.uiScale)}px`;
  }, [settings.appearance]);

  const addToast = useCallback(
    (title: string, message?: string, variant: ToastItem['variant'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const createdAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setToasts((prev) => [...prev.slice(-4), { id, title, message, variant, createdAt }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushSystemLog = useCallback(
    (serverId: number, channelId: number, text: string, kind: SystemLogEntry['kind'] = 'info') => {
      const now = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });
      setSystemLogs((prev) => [
        ...prev.slice(-80),
        { id: `${Date.now()}-${Math.random()}`, server_id: serverId, channel_id: channelId, text, timestamp: now, kind },
      ]);
    },
    []
  );

  // Subtle Web Audio feedback beep for connect/disconnect/mute if soundNotifications enabled
  const playTone = useCallback(
    (freq: number, durationMs = 70) => {
      if (!settings.notifications.soundNotifications) return;
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.value = Math.min(0.08, (settings.audio.speakerVolume / 100) * 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        setTimeout(() => {
          osc.stop();
          ctx.close().catch(() => {});
        }, durationMs);
      } catch {
        // Ignore browser autoplay policies
      }
    },
    [settings.notifications.soundNotifications, settings.audio.speakerVolume]
  );

  // Simulate peer voice activity in active server
  useEffect(() => {
    if (!connectedServerId) return;
    const interval = setInterval(() => {
      setAudioState((prev) => {
        const activePeers = db.client.filter(
          (c) =>
            c.server_id === connectedServerId &&
            c.status === 'ACTIVE' &&
            c.client_id !== currentClientId
        );
        if (activePeers.length === 0) return prev;
        const next = { ...prev };
        for (const peer of activePeers) {
          const cur = next[peer.client_id] ?? {
            micMuted: false,
            deafened: false,
            speaking: false,
            awayMessage: null,
          };
          if (cur.micMuted || cur.deafened) {
            next[peer.client_id] = { ...cur, speaking: false };
          } else {
            // Deterministic-feeling random voice pulse
            const ch = db.channel.find((x) => x.channel_id === peer.channel_id);
            const allowed = canSpeakInChannel(db, peer.client_id, ch);
            next[peer.client_id] = {
              ...cur,
              speaking: allowed && Math.random() < 0.34,
            };
          }
        }
        return next;
      });
    }, 1800);
    return () => clearInterval(interval);
  }, [connectedServerId, currentClientId, db]);

  // Simulate local mic level & Transmitting_Voice state transitions (DPSI Section 3.5)
  const myAudio = currentClientId
    ? audioState[currentClientId] ?? { micMuted: false, deafened: false, speaking: false, awayMessage: null }
    : { micMuted: false, deafened: false, speaking: false, awayMessage: null };

  const activeChannel = useMemo(
    () => db.channel.find((c) => c.channel_id === currentChannelId),
    [db.channel, currentChannelId]
  );

  const canISpeak = useMemo(() => {
    if (!currentClientId || !activeChannel) return false;
    return canSpeakInChannel(db, currentClientId, activeChannel);
  }, [db, currentClientId, activeChannel]);

  useEffect(() => {
    if (!currentClientId || !currentChannelId) {
      setMicLevel(0);
      return;
    }

    const isActivelyTransmitting =
      !myAudio.micMuted &&
      !myAudio.deafened &&
      (settings.audio.activationMode === 'PTT' ? pttPressed : true);

    if (!isActivelyTransmitting) {
      setMicLevel(0);
      setAudioState((prev) => ({
        ...prev,
        [currentClientId]: { ...(prev[currentClientId] ?? myAudio), speaking: false },
      }));
      if (connectionState === 'Transmitting_Voice') {
        setConnectionState('Channel_Active');
      }
      return;
    }

    if (!canISpeak) {
      setMicLevel(8);
      setAudioState((prev) => ({
        ...prev,
        [currentClientId]: { ...(prev[currentClientId] ?? myAudio), speaking: false },
      }));
      if (pttPressed) {
        addToast(
          'Insufficient Talk Power',
          `"${activeChannel?.channel_name}" requires Talk Power ${activeChannel?.needed_talk_power}. Your Talk Power is ${getClientTalkPower(
            db,
            currentClientId
          )}. Audio packet dropped.`,
          'warning'
        );
      }
      return;
    }

    // Active transmission meter
    const timer = setInterval(() => {
      const level =
        settings.audio.activationMode === 'PTT'
          ? Math.min(100, Math.round((45 + Math.random() * 50) * (settings.audio.micVolume / 100)))
          : Math.min(100, Math.round((20 + Math.random() * 65) * (settings.audio.micVolume / 100)));
      setMicLevel(level);
      const speakingNow =
        settings.audio.activationMode === 'PTT'
          ? pttPressed
          : level >= settings.audio.vadThreshold;
      setAudioState((prev) => ({
        ...prev,
        [currentClientId]: { ...(prev[currentClientId] ?? myAudio), speaking: speakingNow },
      }));
      setConnectionState(speakingNow ? 'Transmitting_Voice' : 'Channel_Active');
    }, 140);

    return () => clearInterval(timer);
  }, [
    currentClientId,
    currentChannelId,
    myAudio.micMuted,
    myAudio.deafened,
    settings.audio.activationMode,
    settings.audio.micVolume,
    settings.audio.vadThreshold,
    pttPressed,
    canISpeak,
    activeChannel,
    db,
    connectionState,
    addToast,
  ]);

  // Increment voice_seconds on active client_session while transmitting
  useEffect(() => {
    if (connectionState !== 'Transmitting_Voice' || !activeSessionId) return;
    const secTimer = setInterval(() => {
      setDb((prev) => ({
        ...prev,
        client_session: prev.client_session.map((s) =>
          s.session_id === activeSessionId ? { ...s, voice_seconds: s.voice_seconds + 1 } : s
        ),
      }));
    }, 1000);
    return () => clearInterval(secTimer);
  }, [connectionState, activeSessionId]);

  const disconnectFromServer = useCallback(
    (reason: DisconnectReason = 'DISCONNECT') => {
      if (!connectedServerId) return;
      const nowStr = formatSqlDateTime();
      const srv = db.virtual_server.find((s) => s.server_id === connectedServerId);

      setDb((prev) => ({
        ...prev,
        client: prev.client.map((c) =>
          c.client_id === currentClientId
            ? { ...c, status: 'OFFLINE', channel_id: null, session_token: null }
            : c
        ),
        client_session: prev.client_session.map((s) =>
          s.session_id === activeSessionId
            ? { ...s, disconnect_time: nowStr, disconnect_reason: reason }
            : s
        ),
      }));

      if (currentChannelId && currentClientId) {
        const me = db.client.find((c) => c.client_id === currentClientId);
        pushSystemLog(
          connectedServerId,
          currentChannelId,
          `${me?.nickname ?? 'Client'} disconnected (${reason})`,
          'leave'
        );
      }

      setConnectionState('Disconnected');
      setConnectedServerId(null);
      setCurrentClientId(null);
      setCurrentChannelId(null);
      setActiveSessionId(null);
      setPttPressed(false);
      setWhisperTargetId(null);
      setActiveViewMode('home');
      playTone(340, 90);
      if (settings.notifications.connectionNotifications) {
        addToast('Disconnected', `Left ${srv?.server_name ?? 'server'} (${reason}).`, 'info');
      }
    },
    [
      connectedServerId,
      currentClientId,
      currentChannelId,
      activeSessionId,
      db.virtual_server,
      db.client,
      pushSystemLog,
      playTone,
      settings.notifications.connectionNotifications,
      addToast,
    ]
  );

  const connectToServer = useCallback(
    async (
      params: ConnectParams,
      onStep?: (step: string) => void
    ): Promise<{ ok: boolean; error?: string }> => {
      if (isConnectingRef.current) {
        return { ok: false, error: 'Connection handshake already in progress.' };
      }
      isConnectingRef.current = true;

      try {
        const snapshotAtStart = dbRef.current;
        const targetServer =
          (params.serverId
            ? snapshotAtStart.virtual_server.find((s) => s.server_id === params.serverId)
            : undefined) ??
          snapshotAtStart.virtual_server.find(
            (s) =>
              s.server_port === params.port &&
              (serverMeta[s.server_id]?.address.toLowerCase() === params.address.trim().toLowerCase() ||
                s.server_name.toLowerCase() === params.address.trim().toLowerCase() ||
                params.address.trim().toLowerCase() === 'localhost')
          );

        // Disconnect from previous server if currently connected
        if (connectedServerId) {
          disconnectFromServer('DISCONNECT');
        }

        setConnectionState('Authenticating');
        onStep?.('Connecting to UDP socket...');
        await new Promise((r) => setTimeout(r, 240));
        onStep?.(`Resolving ${params.address}:${params.port}...`);
        await new Promise((r) => setTimeout(r, 240));

        if (!targetServer) {
          setConnectionState('Disconnected');
          return {
            ok: false,
            error: `Server unavailable at ${params.address}:${params.port}. Verify address and port or create the virtual server first.`,
          };
        }

        onStep?.('Authenticating RSA Unique ID & Ban_Rule...');
        await new Promise((r) => setTimeout(r, 260));

        const freshDb = dbRef.current;
        const outcome = simulateAuthenticateClient(freshDb, {
          serverId: targetServer.server_id,
          nickname: params.nickname,
          uniqueId: params.uniqueId,
          ipAddress: settings.account.ipAddress,
          password: params.password,
        });

        if (!outcome.ok) {
          setConnectionState('Disconnected');
          if (outcome.session) {
            const failedSession = outcome.session;
            setDb((prev) => {
              const nextSid =
                prev.client_session.reduce((m, s) => Math.max(m, s.session_id), 0) + 1;
              const safeSid = prev.client_session.some(
                (s) => s.session_id === failedSession.session_id
              )
                ? nextSid
                : failedSession.session_id;
              return {
                ...prev,
                client_session: [...prev.client_session, { ...failedSession, session_id: safeSid }],
              };
            });
          }
          playTone(220, 140);
          return { ok: false, error: outcome.reason };
        }

        onStep?.('Joining server & loading channel tree...');
        await new Promise((r) => setTimeout(r, 220));

        // Re-compute session_id against the latest dbRef after all async waits
        const latestDb = dbRef.current;
        const latestNextSessionId =
          latestDb.client_session.reduce((m, s) => Math.max(m, s.session_id), 0) + 1;
        const finalSession = latestDb.client_session.some(
          (s) => s.session_id === outcome.session.session_id
        )
          ? { ...outcome.session, session_id: latestNextSessionId }
          : outcome.session;
        const { client } = outcome;
        const defaultChannelId =
          client.channel_id ??
          latestDb.channel.find((c) => c.server_id === targetServer.server_id)?.channel_id ??
          null;

        setDb((prev) => {
          const exists = prev.client.some((c) => c.client_id === client.client_id);
          const nextClients = exists
            ? prev.client.map((c) => (c.client_id === client.client_id ? client : c))
            : [...prev.client, client];

          // Assign Normal or Server Admin if new client
          const hasGroup = prev.client_server_group.some((csg) => csg.client_id === client.client_id);
          let nextCsg = prev.client_server_group;
          if (!hasGroup) {
            const defaultGroup =
              prev.server_group.find(
                (g) => g.server_id === targetServer.server_id && g.group_name === 'Normal'
              ) ?? prev.server_group.find((g) => g.server_id === targetServer.server_id);
            if (defaultGroup) {
              nextCsg = [...nextCsg, { client_id: client.client_id, group_id: defaultGroup.group_id }];
            }
          }

          const safeSid = prev.client_session.some((s) => s.session_id === finalSession.session_id)
            ? prev.client_session.reduce((m, s) => Math.max(m, s.session_id), 0) + 1
            : finalSession.session_id;

          return {
            ...prev,
            client: nextClients,
            client_server_group: nextCsg,
            client_session: [...prev.client_session, { ...finalSession, session_id: safeSid }],
          };
        });

        setServerMeta((prev) => ({
          ...prev,
          [targetServer.server_id]: {
            ...(prev[targetServer.server_id] ?? {
              server_id: targetServer.server_id,
              address: params.address,
              is_favorite: false,
              description: 'Custom virtual server',
            }),
            last_connected_at: formatSqlDateTime(),
          },
        }));

        setAudioState((prev) => ({
          ...prev,
          [client.client_id]: prev[client.client_id] ?? {
            micMuted: false,
            deafened: false,
            speaking: false,
            awayMessage: null,
          },
        }));

        setConnectedServerId(targetServer.server_id);
        setSelectedServerId(targetServer.server_id);
        setCurrentClientId(client.client_id);
        setCurrentChannelId(defaultChannelId);
        setSelectedChannelId(defaultChannelId);
        setActiveSessionId(finalSession.session_id);
        setConnectionState(defaultChannelId ? 'Channel_Active' : 'Connected_In_Lobby');
        setActiveViewMode('server');

        if (defaultChannelId) {
          const chName =
            latestDb.channel.find((c) => c.channel_id === defaultChannelId)?.channel_name ?? 'Lobby';
          pushSystemLog(
            targetServer.server_id,
            defaultChannelId,
            `${client.nickname} connected and entered "${chName}"`,
            'join'
          );
        }

        playTone(580, 80);
        if (settings.notifications.connectionNotifications) {
          addToast('Connected', `Joined ${targetServer.server_name} as ${client.nickname}.`, 'success');
        }

        return { ok: true };
      } finally {
        isConnectingRef.current = false;
      }
    },
    [
      serverMeta,
      connectedServerId,
      disconnectFromServer,
      settings.account.ipAddress,
      settings.notifications.connectionNotifications,
      pushSystemLog,
      playTone,
      addToast,
    ]
  );

  const joinVoiceChannel = useCallback(
    (channelId: number, passwordAttempt?: string): boolean => {
      if (!connectedServerId || !currentClientId) {
        addToast('Not Connected', 'Connect to a server before joining a voice channel.', 'warning');
        return false;
      }
      const ch = db.channel.find((c) => c.channel_id === channelId);
      if (!ch || ch.server_id !== connectedServerId) return false;

      if (currentChannelId === channelId) {
        setSelectedChannelId(channelId);
        return true;
      }

      // Check channel capacity
      const currentOccupants = db.client.filter(
        (c) => c.channel_id === channelId && c.status === 'ACTIVE'
      ).length;
      if (currentOccupants >= ch.max_clients) {
        addToast('Channel Full', `"${ch.channel_name}" has reached max capacity (${ch.max_clients}).`, 'error');
        return false;
      }

      // Check join power
      const joinPower = getEffectivePermission(db, currentClientId, 'i_channel_join_power');
      const requiredPwd = channelPasswords[channelId];
      if (requiredPwd && requiredPwd.length > 0 && passwordAttempt !== requiredPwd && joinPower < 75) {
        addToast('Channel Password Required', `Enter the password for "${ch.channel_name}" to join.`, 'warning');
        return false;
      }

      const prevChannelId = currentChannelId;
      const me = db.client.find((c) => c.client_id === currentClientId);

      setDb((prev) => ({
        ...prev,
        client: prev.client.map((c) =>
          c.client_id === currentClientId ? { ...c, channel_id: channelId } : c
        ),
      }));

      setCurrentChannelId(channelId);
      setSelectedChannelId(channelId);
      setConnectionState('Channel_Active');
      setActiveViewMode('server');

      if (prevChannelId) {
        pushSystemLog(
          connectedServerId,
          prevChannelId,
          `${me?.nickname ?? 'Client'} switched to "${ch.channel_name}"`,
          'leave'
        );
      }
      pushSystemLog(
        connectedServerId,
        channelId,
        `${me?.nickname ?? 'Client'} joined "${ch.channel_name}"`,
        'join'
      );
      playTone(500, 65);
      return true;
    },
    [
      connectedServerId,
      currentClientId,
      currentChannelId,
      db,
      channelPasswords,
      pushSystemLog,
      playTone,
      addToast,
    ]
  );

  const leaveVoiceChannel = useCallback(() => {
    if (!connectedServerId || !currentClientId || !currentChannelId) return;
    const lobby = db.channel.find(
      (c) => c.server_id === connectedServerId && c.channel_name.toLowerCase().includes('lobby')
    );
    const me = db.client.find((c) => c.client_id === currentClientId);
    pushSystemLog(connectedServerId, currentChannelId, `${me?.nickname ?? 'Client'} left voice channel`, 'leave');

    if (lobby && lobby.channel_id !== currentChannelId) {
      setDb((prev) => ({
        ...prev,
        client: prev.client.map((c) =>
          c.client_id === currentClientId ? { ...c, channel_id: lobby.channel_id } : c
        ),
      }));
      setCurrentChannelId(lobby.channel_id);
      setSelectedChannelId(lobby.channel_id);
      setConnectionState('Connected_In_Lobby');
      addToast('Returned to Lobby', `Moved back to ${lobby.channel_name}.`, 'info');
    } else {
      setDb((prev) => ({
        ...prev,
        client: prev.client.map((c) =>
          c.client_id === currentClientId ? { ...c, channel_id: null } : c
        ),
      }));
      setCurrentChannelId(null);
      setConnectionState('Connected_In_Lobby');
      addToast('Left Voice Channel', 'Microphone transmission stopped.', 'info');
    }
    setPttPressed(false);
    playTone(380, 70);
  }, [connectedServerId, currentClientId, currentChannelId, db.channel, db.client, pushSystemLog, playTone, addToast]);

  const toggleMicMute = useCallback(() => {
    if (!currentClientId) return;
    setAudioState((prev) => {
      const cur = prev[currentClientId] ?? { micMuted: false, deafened: false, speaking: false, awayMessage: null };
      const nextMuted = !cur.micMuted;
      playTone(nextMuted ? 320 : 520, 55);
      return {
        ...prev,
        [currentClientId]: {
          ...cur,
          micMuted: nextMuted,
          deafened: nextMuted ? cur.deafened : false,
          speaking: false,
        },
      };
    });
  }, [currentClientId, playTone]);

  const toggleDeafen = useCallback(() => {
    if (!currentClientId) return;
    setAudioState((prev) => {
      const cur = prev[currentClientId] ?? { micMuted: false, deafened: false, speaking: false, awayMessage: null };
      const nextDeafened = !cur.deafened;
      playTone(nextDeafened ? 280 : 560, 60);
      return {
        ...prev,
        [currentClientId]: {
          ...cur,
          deafened: nextDeafened,
          micMuted: nextDeafened ? true : false,
          speaking: false,
        },
      };
    });
  }, [currentClientId, playTone]);

  // Global keyboard shortcuts (Ctrl+M Mute, Ctrl+D Deafen, and PTT hotkey)
  const pttHoldRef = useRef(false);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMicMute();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        toggleDeafen();
        return;
      }

      if (
        !isTyping &&
        settings.audio.activationMode === 'PTT' &&
        currentChannelId &&
        (e.code === settings.audio.pttKey || e.key === settings.audio.pttKey || (settings.audio.pttKey === 'Space' && e.code === 'Space'))
      ) {
        e.preventDefault();
        if (!pttHoldRef.current) {
          pttHoldRef.current = true;
          setPttPressed(true);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (
        pttHoldRef.current &&
        (e.code === settings.audio.pttKey || e.key === settings.audio.pttKey || (settings.audio.pttKey === 'Space' && e.code === 'Space'))
      ) {
        pttHoldRef.current = false;
        setPttPressed(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [toggleMicMute, toggleDeafen, settings.audio.activationMode, settings.audio.pttKey, currentChannelId]);

  const updateSettings = useCallback((updater: (prev: AppSettings) => AppSettings) => {
    setSettings((prev) => updater(prev));
  }, []);

  // Server CRUD
  const createServer = useCallback(
    (input: {
      server_name: string;
      server_port: number;
      max_clients: number;
      server_password: string | null;
      address: string;
      description: string;
      is_favorite: boolean;
    }) => {
      const trimmed = input.server_name.trim();
      if (!trimmed) return { ok: false, error: 'Server name is required.' };
      if (input.server_port < 1024 || input.server_port > 65535) {
        return { ok: false, error: 'Server port must be between 1024 and 65535.' };
      }
      if (db.virtual_server.some((s) => s.server_port === input.server_port)) {
        return { ok: false, error: `Port ${input.server_port} is already assigned to another virtual server.` };
      }
      if (input.max_clients <= 0) return { ok: false, error: 'Max clients must be greater than 0.' };

      const nextServerId = db.virtual_server.reduce((m, s) => Math.max(m, s.server_id), 0) + 1;
      const nextChannelId = db.channel.reduce((m, c) => Math.max(m, c.channel_id), 0) + 1;
      const nextGroupId = db.server_group.reduce((m, g) => Math.max(m, g.group_id), 0) + 1;
      const nextPermId = db.group_permission.reduce((m, p) => Math.max(m, p.permission_id), 0) + 1;
      const nowStr = formatSqlDateTime();

      const newServer: VirtualServer = {
        server_id: nextServerId,
        server_name: trimmed,
        server_port: input.server_port,
        max_clients: input.max_clients,
        server_password: input.server_password?.trim() || null,
        created_at: nowStr,
      };

      // Provision default Lobby channel and Server Admin / Normal groups
      const defaultLobby: Channel = {
        channel_id: nextChannelId,
        server_id: nextServerId,
        parent_channel_id: null,
        channel_name: 'Lobby',
        channel_topic: `Welcome to ${trimmed}`,
        codec: 4,
        codec_quality: 7,
        max_clients: input.max_clients,
        needed_talk_power: 0,
        created_at: nowStr,
      };

      setDb((prev) => ({
        ...prev,
        virtual_server: [...prev.virtual_server, newServer],
        channel: [...prev.channel, defaultLobby],
        server_group: [
          ...prev.server_group,
          { group_id: nextGroupId, server_id: nextServerId, group_name: 'Server Admin', group_type: 'SERVER' },
          { group_id: nextGroupId + 1, server_id: nextServerId, group_name: 'Normal', group_type: 'SERVER' },
        ],
        group_permission: [
          ...prev.group_permission,
          { permission_id: nextPermId, group_id: nextGroupId, perm_name: 'i_client_talk_power', perm_value: 100 },
          { permission_id: nextPermId + 1, group_id: nextGroupId, perm_name: 'i_permission_modify_power', perm_value: 100 },
          { permission_id: nextPermId + 2, group_id: nextGroupId, perm_name: 'b_channel_create_permanent', perm_value: 1 },
          { permission_id: nextPermId + 3, group_id: nextGroupId, perm_name: 'b_ft_upload_files', perm_value: 1 },
          { permission_id: nextPermId + 4, group_id: nextGroupId + 1, perm_name: 'i_client_talk_power', perm_value: 50 },
          { permission_id: nextPermId + 5, group_id: nextGroupId + 1, perm_name: 'b_ft_upload_files', perm_value: 1 },
        ],
      }));

      setServerMeta((prev) => ({
        ...prev,
        [nextServerId]: {
          server_id: nextServerId,
          address: input.address.trim() || 'localhost',
          is_favorite: input.is_favorite,
          last_connected_at: null,
          description: input.description.trim() || 'Virtual voice server',
        },
      }));

      addToast('Server Created', `"${trimmed}" created on port ${input.server_port}.`, 'success');
      return { ok: true, server: newServer };
    },
    [db.virtual_server, db.channel, db.server_group, db.group_permission, addToast]
  );

  const updateServer = useCallback(
    (
      serverId: number,
      input: Partial<VirtualServer> & { address?: string; description?: string; is_favorite?: boolean }
    ) => {
      if (
        input.server_port !== undefined &&
        (input.server_port < 1024 ||
          input.server_port > 65535 ||
          db.virtual_server.some((s) => s.server_id !== serverId && s.server_port === input.server_port))
      ) {
        return { ok: false, error: 'Port must be unique and between 1024 and 65535.' };
      }

      setDb((prev) => ({
        ...prev,
        virtual_server: prev.virtual_server.map((s) =>
          s.server_id === serverId
            ? {
                ...s,
                server_name: input.server_name?.trim() || s.server_name,
                server_port: input.server_port ?? s.server_port,
                max_clients: input.max_clients ?? s.max_clients,
                server_password:
                  input.server_password !== undefined ? input.server_password : s.server_password,
              }
            : s
        ),
      }));

      setServerMeta((prev) => ({
        ...prev,
        [serverId]: {
          ...(prev[serverId] ?? {
            server_id: serverId,
            address: 'localhost',
            is_favorite: false,
            last_connected_at: null,
            description: '',
          }),
          address: input.address ?? prev[serverId]?.address ?? 'localhost',
          description: input.description ?? prev[serverId]?.description ?? '',
          is_favorite: input.is_favorite ?? prev[serverId]?.is_favorite ?? false,
        },
      }));

      addToast('Server Updated', 'Virtual server settings saved.', 'success');
      return { ok: true };
    },
    [db.virtual_server, addToast]
  );

  const deleteServer = useCallback(
    (serverId: number) => {
      if (connectedServerId === serverId) {
        disconnectFromServer('DISCONNECT');
      }
      const deletedChannelIds = new Set(
        db.channel.filter((c) => c.server_id === serverId).map((c) => c.channel_id)
      );
      const deletedGroupIds = new Set(
        db.server_group.filter((g) => g.server_id === serverId).map((g) => g.group_id)
      );
      const deletedClientIds = new Set(
        db.client.filter((c) => c.server_id === serverId).map((c) => c.client_id)
      );

      setDb((prev) => ({
        ...prev,
        virtual_server: prev.virtual_server.filter((s) => s.server_id !== serverId),
        channel: prev.channel.filter((c) => c.server_id !== serverId),
        server_group: prev.server_group.filter((g) => g.server_id !== serverId),
        ban_rule: prev.ban_rule.filter((b) => b.server_id !== serverId),
        client: prev.client.filter((c) => c.server_id !== serverId),
        group_permission: prev.group_permission.filter((gp) => !deletedGroupIds.has(gp.group_id)),
        client_server_group: prev.client_server_group.filter(
          (csg) => !deletedClientIds.has(csg.client_id) && !deletedGroupIds.has(csg.group_id)
        ),
        client_permission: prev.client_permission.filter((cp) => !deletedClientIds.has(cp.client_id)),
        channel_file: prev.channel_file.filter((f) => !deletedChannelIds.has(f.channel_id)),
        chat_message: prev.chat_message.filter((m) => !deletedChannelIds.has(m.channel_id)),
        client_session: prev.client_session.filter((s) => s.server_id !== serverId),
      }));

      if (selectedServerId === serverId) {
        setSelectedServerId(null);
      }
      addToast('Server Deleted', 'Virtual server and related records removed.', 'info');
    },
    [connectedServerId, disconnectFromServer, db.channel, db.server_group, db.client, selectedServerId, addToast]
  );

  const toggleServerFavorite = useCallback((serverId: number) => {
    setServerMeta((prev) => {
      const cur = prev[serverId] ?? {
        server_id: serverId,
        address: 'localhost',
        is_favorite: false,
        last_connected_at: null,
        description: '',
      };
      return { ...prev, [serverId]: { ...cur, is_favorite: !cur.is_favorite } };
    });
  }, []);

  // Channel CRUD (UC-TS-02)
  const createChannel = useCallback(
    (input: {
      server_id: number;
      parent_channel_id: number | null;
      channel_name: string;
      channel_topic: string;
      codec: 4 | 5;
      codec_quality: number;
      max_clients: number;
      needed_talk_power: number;
      channel_password?: string;
    }) => {
      if (currentClientId && connectedServerId === input.server_id && !canCreateChannel(db, currentClientId)) {
        return { ok: false, error: 'Insufficient permission power (b_channel_create_permanent / i_channel_create_power).' };
      }
      const name = input.channel_name.trim();
      if (!name) return { ok: false, error: 'Channel name is required.' };
      if (input.max_clients <= 0) return { ok: false, error: 'Max clients must be > 0.' };
      if (input.needed_talk_power < 0) return { ok: false, error: 'Needed talk power must be >= 0.' };

      const nextChannelId = db.channel.reduce((m, c) => Math.max(m, c.channel_id), 0) + 1;
      const newChannel: Channel = {
        channel_id: nextChannelId,
        server_id: input.server_id,
        parent_channel_id: input.parent_channel_id,
        channel_name: name,
        channel_topic: input.channel_topic.trim() || null,
        codec: input.codec,
        codec_quality: Math.min(10, Math.max(1, input.codec_quality)),
        max_clients: input.max_clients,
        needed_talk_power: input.needed_talk_power,
        created_at: formatSqlDateTime(),
      };

      setDb((prev) => ({ ...prev, channel: [...prev.channel, newChannel] }));
      if (input.channel_password?.trim()) {
        setChannelPasswords((prev) => ({ ...prev, [nextChannelId]: input.channel_password!.trim() }));
      }
      setSelectedChannelId(nextChannelId);
      addToast('Channel Created', `"${name}" added to channel tree.`, 'success');
      return { ok: true, channel: newChannel };
    },
    [currentClientId, connectedServerId, db, addToast]
  );

  const updateChannel = useCallback(
    (channelId: number, input: Partial<Channel> & { channel_password?: string }) => {
      if (input.channel_name !== undefined && !input.channel_name.trim()) {
        return { ok: false, error: 'Channel name cannot be empty.' };
      }
      if (input.parent_channel_id === channelId) {
        return { ok: false, error: 'Channel cannot be its own parent.' };
      }

      setDb((prev) => ({
        ...prev,
        channel: prev.channel.map((c) =>
          c.channel_id === channelId
            ? {
                ...c,
                channel_name: input.channel_name?.trim() ?? c.channel_name,
                channel_topic:
                  input.channel_topic !== undefined ? input.channel_topic : c.channel_topic,
                parent_channel_id:
                  input.parent_channel_id !== undefined ? input.parent_channel_id : c.parent_channel_id,
                codec: input.codec ?? c.codec,
                codec_quality: input.codec_quality ?? c.codec_quality,
                max_clients: input.max_clients ?? c.max_clients,
                needed_talk_power: input.needed_talk_power ?? c.needed_talk_power,
              }
            : c
        ),
      }));

      if (input.channel_password !== undefined) {
        setChannelPasswords((prev) => {
          const next = { ...prev };
          if (input.channel_password?.trim()) {
            next[channelId] = input.channel_password.trim();
          } else {
            delete next[channelId];
          }
          return next;
        });
      }

      addToast('Channel Updated', 'Channel configuration saved.', 'success');
      return { ok: true };
    },
    [addToast]
  );

  const deleteChannel = useCallback(
    (channelId: number) => {
      const target = db.channel.find((c) => c.channel_id === channelId);
      if (!target) return;

      const siblingLobby = db.channel.find(
        (c) => c.server_id === target.server_id && c.channel_id !== channelId
      );

      // Re-parent any subchannels to null, move clients in deleted channel to siblingLobby or null, remove channel files/chat
      setDb((prev) => ({
        ...prev,
        channel: prev.channel
          .filter((c) => c.channel_id !== channelId)
          .map((c) => (c.parent_channel_id === channelId ? { ...c, parent_channel_id: null } : c)),
        client: prev.client.map((cl) =>
          cl.channel_id === channelId
            ? { ...cl, channel_id: cl.status === 'ACTIVE' ? siblingLobby?.channel_id ?? null : null }
            : cl
        ),
        channel_file: prev.channel_file.filter((f) => f.channel_id !== channelId),
        chat_message: prev.chat_message.filter((m) => m.channel_id !== channelId),
      }));

      if (currentChannelId === channelId) {
        setCurrentChannelId(siblingLobby?.channel_id ?? null);
      }
      if (selectedChannelId === channelId) {
        setSelectedChannelId(siblingLobby?.channel_id ?? null);
      }
      addToast('Channel Deleted', `"${target.channel_name}" removed.`, 'info');
    },
    [db.channel, currentChannelId, selectedChannelId, addToast]
  );

  // Chat & File Browser (UC-TS-04)
  const sendChatMessage = useCallback(
    (channelId: number, text: string) => {
      const trimmed = text.trim();
      if (!trimmed || !currentClientId) return;
      setDb((prev) => {
        const nextId = prev.chat_message.reduce((m, x) => Math.max(m, x.message_id), 0) + 1;
        return {
          ...prev,
          chat_message: [
            ...prev.chat_message,
            {
              message_id: nextId,
              channel_id: channelId,
              client_id: currentClientId,
              message_text: trimmed.slice(0, 500),
              sent_at: formatSqlDateTime(),
            },
          ],
        };
      });
    },
    [currentClientId]
  );

  const uploadChannelFile = useCallback(
    (channelId: number, fileName: string, fileSize: number, mediaType: MediaType) => {
      if (!currentClientId) return { ok: false, error: 'You must be connected to upload files.' };
      if (!canUploadFile(db, currentClientId)) {
        return { ok: false, error: 'Missing permission b_ft_upload_files.' };
      }
      if (fileSize <= 0) return { ok: false, error: 'File cannot be empty.' };
      if (fileSize > 25 * 1024 * 1024) {
        return { ok: false, error: 'File exceeds server transfer quota (max 25 MB).' };
      }

      const uploadedAt = formatSqlDateTime();
      setDb((prev) => {
        const nextId = prev.channel_file.reduce((m, f) => Math.max(m, f.file_id), 0) + 1;
        const newFile: ChannelFile = {
          file_id: nextId,
          channel_id: channelId,
          client_id: currentClientId,
          file_name: fileName,
          file_size: fileSize,
          media_type: mediaType,
          uploaded_at: uploadedAt,
        };
        return { ...prev, channel_file: [...prev.channel_file, newFile] };
      });
      addToast('File Uploaded', `"${fileName}" saved to Channel File Browser.`, 'success');
      return { ok: true };
    },
    [currentClientId, db, addToast]
  );

  const deleteChannelFile = useCallback(
    (fileId: number) => {
      const file = db.channel_file.find((f) => f.file_id === fileId);
      if (!file || !currentClientId) return;
      if (!canDeleteFile(db, currentClientId, file.client_id)) {
        addToast('Permission Denied', 'Insufficient permission (b_ft_delete_files) to delete this file.', 'error');
        return;
      }
      setDb((prev) => ({
        ...prev,
        channel_file: prev.channel_file.filter((f) => f.file_id !== fileId),
      }));
      addToast('File Deleted', `"${file.file_name}" removed.`, 'info');
    },
    [db, currentClientId, addToast]
  );

  // Member Moderation
  const muteClientByMod = useCallback(
    (targetClientId: number) => {
      if (!currentClientId || !canMuteOrMove(db, currentClientId)) {
        addToast('Permission Denied', 'Requires b_client_mute_others or Moderator power.', 'error');
        return;
      }
      const target = db.client.find((c) => c.client_id === targetClientId);
      setAudioState((prev) => {
        const cur = prev[targetClientId] ?? { micMuted: false, deafened: false, speaking: false, awayMessage: null };
        const nextMuted = !cur.micMuted;
        addToast(
          nextMuted ? 'Client Muted' : 'Client Unmuted',
          `${target?.nickname ?? 'Client'} microphone ${nextMuted ? 'muted' : 'unmuted'}.`,
          'info'
        );
        return {
          ...prev,
          [targetClientId]: { ...cur, micMuted: nextMuted, speaking: false },
        };
      });
    },
    [currentClientId, db, addToast]
  );

  const moveClientToChannel = useCallback(
    (targetClientId: number, channelId: number) => {
      if (!currentClientId || !canMuteOrMove(db, currentClientId)) {
        addToast('Permission Denied', 'Insufficient permission to move clients.', 'error');
        return;
      }
      const target = db.client.find((c) => c.client_id === targetClientId);
      const ch = db.channel.find((c) => c.channel_id === channelId);
      if (!target || !ch) return;

      setDb((prev) => ({
        ...prev,
        client: prev.client.map((c) =>
          c.client_id === targetClientId ? { ...c, channel_id: channelId } : c
        ),
      }));
      pushSystemLog(ch.server_id, channelId, `${target.nickname} was moved to "${ch.channel_name}"`, 'info');
      addToast('Client Moved', `Moved ${target.nickname} to "${ch.channel_name}".`, 'success');
    },
    [currentClientId, db, pushSystemLog, addToast]
  );

  const kickClient = useCallback(
    (targetClientId: number) => {
      if (!currentClientId || !canKickClient(db, currentClientId, targetClientId)) {
        addToast('Permission Denied', 'Requires i_client_kick_from_server_power >= 50.', 'error');
        return;
      }
      const target = db.client.find((c) => c.client_id === targetClientId);
      if (!target) return;
      const nowStr = formatSqlDateTime();

      setDb((prev) => ({
        ...prev,
        client: prev.client.map((c) =>
          c.client_id === targetClientId
            ? { ...c, status: 'OFFLINE', channel_id: null, session_token: null }
            : c
        ),
        client_session: prev.client_session.map((s) =>
          s.client_id === targetClientId && s.disconnect_time === null
            ? { ...s, disconnect_time: nowStr, disconnect_reason: 'KICKED' }
            : s
        ),
      }));

      if (target.channel_id) {
        pushSystemLog(target.server_id, target.channel_id, `${target.nickname} was kicked from server`, 'warning');
      }
      addToast('Client Kicked', `${target.nickname} disconnected from server.`, 'warning');
    },
    [currentClientId, db, pushSystemLog, addToast]
  );

  const banClient = useCallback(
    (targetClientId: number, reason: string) => {
      if (!currentClientId || !canBanClient(db, currentClientId, targetClientId)) {
        addToast('Permission Denied', 'Requires i_client_ban_power >= 50.', 'error');
        return;
      }
      const target = db.client.find((c) => c.client_id === targetClientId);
      if (!target) return;
      const nowStr = formatSqlDateTime();
      const nextBanId = db.ban_rule.reduce((m, b) => Math.max(m, b.ban_id), 0) + 1;

      setDb((prev) => ({
        ...prev,
        ban_rule: [
          ...prev.ban_rule,
          {
            ban_id: nextBanId,
            server_id: target.server_id,
            client_unique_id: target.client_unique_id,
            ip_address: target.ip_address,
            reason: reason.trim() || 'Banned by Server Admin',
            banned_at: nowStr,
          },
        ],
        client: prev.client.map((c) =>
          c.client_id === targetClientId
            ? { ...c, status: 'OFFLINE', channel_id: null, session_token: null }
            : c
        ),
        client_session: prev.client_session.map((s) =>
          s.client_id === targetClientId && s.disconnect_time === null
            ? { ...s, disconnect_time: nowStr, disconnect_reason: 'KICKED' }
            : s
        ),
      }));

      addToast('Client Banned', `${target.nickname} added to Ban List.`, 'error');
    },
    [currentClientId, db, addToast]
  );

  // Ban Rule management
  const addBanRule = useCallback(
    (
      serverId: number,
      input: { client_unique_id: string | null; ip_address: string | null; reason: string }
    ) => {
      const uid = input.client_unique_id?.trim() || null;
      const ip = input.ip_address?.trim() || null;
      if (!uid && !ip) return { ok: false, error: 'Provide either a Client Unique ID or an IP Address.' };
      if (!input.reason.trim()) return { ok: false, error: 'Ban reason is required.' };

      const nextBanId = db.ban_rule.reduce((m, b) => Math.max(m, b.ban_id), 0) + 1;
      setDb((prev) => ({
        ...prev,
        ban_rule: [
          ...prev.ban_rule,
          {
            ban_id: nextBanId,
            server_id: serverId,
            client_unique_id: uid,
            ip_address: ip,
            reason: input.reason.trim(),
            banned_at: formatSqlDateTime(),
          },
        ],
      }));
      addToast('Ban Rule Added', 'Entry saved to ban_rule table.', 'warning');
      return { ok: true };
    },
    [db.ban_rule, addToast]
  );

  const removeBanRule = useCallback(
    (banId: number) => {
      setDb((prev) => ({
        ...prev,
        ban_rule: prev.ban_rule.filter((b) => b.ban_id !== banId),
      }));
      addToast('Ban Removed', 'Client/IP ban lifted.', 'success');
    },
    [addToast]
  );

  // Groups & Permissions (UC-TS-05, Algo-04)
  const createGroup = useCallback(
    (serverId: number, groupName: string, groupType: GroupType) => {
      const name = groupName.trim();
      if (!name) return { ok: false, error: 'Group name is required.' };
      if (
        db.server_group.some(
          (g) => g.server_id === serverId && g.group_name.toLowerCase() === name.toLowerCase()
        )
      ) {
        return { ok: false, error: 'Group name already exists on this server.' };
      }

      const nextId = db.server_group.reduce((m, g) => Math.max(m, g.group_id), 0) + 1;
      const nextPermId = db.group_permission.reduce((m, p) => Math.max(m, p.permission_id), 0) + 1;

      setDb((prev) => ({
        ...prev,
        server_group: [
          ...prev.server_group,
          { group_id: nextId, server_id: serverId, group_name: name, group_type: groupType },
        ],
        group_permission: [
          ...prev.group_permission,
          { permission_id: nextPermId, group_id: nextId, perm_name: 'i_client_talk_power', perm_value: 50 },
        ],
      }));
      addToast('Group Created', `${groupType} group "${name}" created.`, 'success');
      return { ok: true };
    },
    [db.server_group, db.group_permission, addToast]
  );

  const renameGroup = useCallback(
    (groupId: number, newName: string) => {
      const name = newName.trim();
      if (!name) return { ok: false, error: 'Group name cannot be empty.' };
      setDb((prev) => ({
        ...prev,
        server_group: prev.server_group.map((g) =>
          g.group_id === groupId ? { ...g, group_name: name } : g
        ),
      }));
      addToast('Group Renamed', `Renamed group to "${name}".`, 'success');
      return { ok: true };
    },
    [addToast]
  );

  const deleteGroup = useCallback(
    (groupId: number) => {
      setDb((prev) => ({
        ...prev,
        server_group: prev.server_group.filter((g) => g.group_id !== groupId),
        group_permission: prev.group_permission.filter((gp) => gp.group_id !== groupId),
        client_server_group: prev.client_server_group.filter((csg) => csg.group_id !== groupId),
      }));
      addToast('Group Deleted', 'Group and its permission bindings removed.', 'info');
    },
    [addToast]
  );

  const toggleGroupMember = useCallback(
    (groupId: number, clientId: number) => {
      const exists = db.client_server_group.some(
        (csg) => csg.group_id === groupId && csg.client_id === clientId
      );
      setDb((prev) => ({
        ...prev,
        client_server_group: exists
          ? prev.client_server_group.filter(
              (csg) => !(csg.group_id === groupId && csg.client_id === clientId)
            )
          : [...prev.client_server_group, { client_id: clientId, group_id: groupId }],
      }));
    },
    [db.client_server_group]
  );

  const setGroupPermissionValue = useCallback(
    (groupId: number, permName: string, permValue: number) => {
      // Algo-04 check: if connected, enforce i_permission_modify_power
      if (currentClientId) {
        const actorPower = getEffectivePermission(db, currentClientId, 'i_permission_modify_power');
        if (!canManagePermissions(db, currentClientId)) {
          return { ok: false, error: 'Insufficient permission (i_permission_modify_power).' };
        }
        if (permValue > actorPower) {
          return {
            ok: false,
            error: `Requested value (${permValue}) exceeds your max permission modify power (${actorPower}).`,
          };
        }
      }

      setDb((prev) => {
        const existing = prev.group_permission.find(
          (gp) => gp.group_id === groupId && gp.perm_name === permName
        );
        if (existing) {
          return {
            ...prev,
            group_permission: prev.group_permission.map((gp) =>
              gp.permission_id === existing.permission_id ? { ...gp, perm_value: permValue } : gp
            ),
          };
        }
        const nextId = prev.group_permission.reduce((m, p) => Math.max(m, p.permission_id), 0) + 1;
        return {
          ...prev,
          group_permission: [
            ...prev.group_permission,
            { permission_id: nextId, group_id: groupId, perm_name: permName, perm_value: permValue },
          ],
        };
      });
      return { ok: true };
    },
    [currentClientId, db]
  );

  const setClientPermissionOverride = useCallback(
    (clientId: number, permName: string, permValue: number) => {
      if (currentClientId) {
        const actorPower = getEffectivePermission(db, currentClientId, 'i_permission_modify_power');
        if (!canManagePermissions(db, currentClientId)) {
          return { ok: false, error: 'Insufficient permission (i_permission_modify_power).' };
        }
        if (permValue > actorPower) {
          return { ok: false, error: `Exceeds max permission modify power (${actorPower}).` };
        }
      }

      setDb((prev) => {
        const exists = prev.client_permission.some(
          (cp) => cp.client_id === clientId && cp.perm_name === permName
        );
        return {
          ...prev,
          client_permission: exists
            ? prev.client_permission.map((cp) =>
                cp.client_id === clientId && cp.perm_name === permName
                  ? { ...cp, perm_value: permValue }
                  : cp
              )
            : [...prev.client_permission, { client_id: clientId, perm_name: permName, perm_value: permValue }],
        };
      });
      return { ok: true };
    },
    [currentClientId, db]
  );

  const removeClientPermissionOverride = useCallback((clientId: number, permName: string) => {
    setDb((prev) => ({
      ...prev,
      client_permission: prev.client_permission.filter(
        (cp) => !(cp.client_id === clientId && cp.perm_name === permName)
      ),
    }));
  }, []);

  const openContextMenu = useCallback(
    (x: number, y: number, items: ContextMenuState['items']) => {
      const clampedX = Math.min(x, window.innerWidth - 220);
      const clampedY = Math.min(y, window.innerHeight - items.length * 36 - 24);
      setContextMenu({ x: Math.max(8, clampedX), y: Math.max(8, clampedY), items });
    },
    []
  );

  const closeContextMenu = useCallback(() => setContextMenu(null), []);

  const resetDatabaseToSeed = useCallback(() => {
    setDb(INITIAL_DATABASE);
    setServerMeta(INITIAL_SERVER_BOOKMARKS);
    setConnectionState('Disconnected');
    setConnectedServerId(null);
    setCurrentClientId(null);
    setCurrentChannelId(null);
    setActiveSessionId(null);
    setActiveViewMode('home');
    addToast('Database Reset', 'Restored db_teamspeak_voip to initial seed state.', 'info');
  }, [addToast]);

  const value: VoipContextValue = {
    db,
    serverMeta,
    channelPasswords,
    settings,
    connectionState,
    connectedServerId,
    selectedServerId,
    activeViewMode,
    currentClientId,
    currentChannelId,
    selectedChannelId,
    audioState,
    micLevel,
    pttPressed,
    whisperTargetId,
    systemLogs,
    toasts,
    activeModal,
    contextMenu,
    searchQuery,
    setSearchQuery,
    setActiveViewMode,
    setSelectedServerId,
    setSelectedChannelId,
    setActiveModal,
    openContextMenu,
    closeContextMenu,
    addToast,
    dismissToast,
    connectToServer,
    disconnectFromServer,
    joinVoiceChannel,
    leaveVoiceChannel,
    toggleMicMute,
    toggleDeafen,
    setPttPressed,
    setWhisperTargetId,
    updateSettings,
    createServer,
    updateServer,
    deleteServer,
    toggleServerFavorite,
    createChannel,
    updateChannel,
    deleteChannel,
    sendChatMessage,
    uploadChannelFile,
    deleteChannelFile,
    muteClientByMod,
    moveClientToChannel,
    kickClient,
    banClient,
    addBanRule,
    removeBanRule,
    createGroup,
    renameGroup,
    deleteGroup,
    toggleGroupMember,
    setGroupPermissionValue,
    setClientPermissionOverride,
    removeClientPermissionOverride,
    resetDatabaseToSeed,
  };

  return <VoipContext.Provider value={value}>{children}</VoipContext.Provider>;
};

export function useVoipStore(): VoipContextValue {
  const ctx = useContext(VoipContext);
  if (!ctx) throw new Error('useVoipStore must be used inside VoipProvider');
  return ctx;
}
