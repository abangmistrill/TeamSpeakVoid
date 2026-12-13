export type CodecType = 4 | 5; // 4 = Opus Voice, 5 = Opus Music
export type GroupType = 'SERVER' | 'CHANNEL';
export type ClientStatus = 'ACTIVE' | 'OFFLINE';
export type MediaType = 'Avatar' | 'Icon' | 'Attachment';
export type ConnectionResult = 'SUCCESS' | 'REJECTED_BAN' | 'REJECTED_FULL' | 'WRONG_PASSWORD';
export type DisconnectReason = 'DISCONNECT' | 'TIMEOUT' | 'KICKED';

// 11 Core Database Tables from db_teamspeak_voip
export interface VirtualServer {
  server_id: number;
  server_name: string;
  server_port: number;
  max_clients: number;
  server_password: string | null;
  created_at: string;
}

export interface Channel {
  channel_id: number;
  server_id: number;
  parent_channel_id: number | null;
  channel_name: string;
  channel_topic: string | null;
  codec: CodecType;
  codec_quality: number; // 1 - 10
  max_clients: number;
  needed_talk_power: number;
  created_at: string;
}

export interface ServerGroup {
  group_id: number;
  server_id: number;
  group_name: string;
  group_type: GroupType;
}

export interface BanRule {
  ban_id: number;
  server_id: number;
  client_unique_id: string | null;
  ip_address: string | null;
  reason: string;
  banned_at: string;
}

export interface Client {
  client_id: number;
  server_id: number;
  channel_id: number | null;
  client_unique_id: string;
  nickname: string;
  ip_address: string | null;
  session_token: string | null;
  status: ClientStatus;
  registered_at: string;
}

export interface GroupPermission {
  permission_id: number;
  group_id: number;
  perm_name: string;
  perm_value: number;
}

export interface ClientServerGroup {
  client_id: number;
  group_id: number;
}

export interface ClientPermission {
  client_id: number;
  perm_name: string;
  perm_value: number;
}

export interface ChannelFile {
  file_id: number;
  channel_id: number;
  client_id: number;
  file_name: string;
  file_size: number;
  media_type: MediaType;
  uploaded_at: string;
}

export interface ClientSession {
  session_id: number;
  client_id: number;
  server_id: number;
  connect_time: string;
  disconnect_time: string | null;
  connection_result: ConnectionResult;
  disconnect_reason: DisconnectReason | null;
  ip_address: string | null;
  voice_seconds: number;
}

export interface ChatMessage {
  message_id: number;
  channel_id: number;
  client_id: number;
  message_text: string;
  sent_at: string;
}

export interface DatabaseState {
  virtual_server: VirtualServer[];
  channel: Channel[];
  server_group: ServerGroup[];
  ban_rule: BanRule[];
  client: Client[];
  group_permission: GroupPermission[];
  client_server_group: ClientServerGroup[];
  client_permission: ClientPermission[];
  channel_file: ChannelFile[];
  client_session: ClientSession[];
  chat_message: ChatMessage[];
}

// Client Runtime & UI Extension Types (non-DB client runtime state)
export type ClientConnectionState =
  | 'Disconnected'
  | 'Authenticating'
  | 'Connected_In_Lobby'
  | 'Channel_Active'
  | 'Transmitting_Voice';

export interface ServerBookmarkMeta {
  server_id: number;
  address: string;
  is_favorite: boolean;
  last_connected_at: string | null;
  description: string;
}

export interface ClientAudioState {
  micMuted: boolean;
  deafened: boolean;
  speaking: boolean;
  awayMessage: string | null;
}

export interface SystemLogEntry {
  id: string;
  channel_id: number;
  server_id: number;
  text: string;
  timestamp: string;
  kind: 'info' | 'join' | 'leave' | 'warning' | 'error';
}

export interface AppearanceSettings {
  theme: 'dark' | 'light';
  accentColor: string;
  uiScale: number; // 0.9, 1, 1.05
}

export interface AudioSettings {
  inputDevice: string;
  outputDevice: string;
  micVolume: number;
  speakerVolume: number;
  activationMode: 'VAD' | 'PTT';
  pttKey: string;
  vadThreshold: number;
  noiseReduction: boolean;
  echoCancellation: boolean;
}

export interface NotificationSettings {
  messageNotifications: boolean;
  connectionNotifications: boolean;
  soundNotifications: boolean;
}

export interface AccountSettings {
  nickname: string;
  avatarColor: string;
  uniqueId: string;
  ipAddress: string;
}

export interface AppSettings {
  appearance: AppearanceSettings;
  audio: AudioSettings;
  notifications: NotificationSettings;
  account: AccountSettings;
}

export type ActiveModalType =
  | null
  | { type: 'connect'; prefillServerId?: number }
  | { type: 'server'; mode: 'create' | 'edit'; serverId?: number }
  | { type: 'channel'; mode: 'create' | 'edit'; serverId: number; channelId?: number; parentChannelId?: number | null }
  | { type: 'files'; channelId: number }
  | { type: 'permissions'; serverId: number; initialGroupId?: number }
  | { type: 'bans'; serverId: number }
  | { type: 'sessions'; serverId?: number }
  | { type: 'settings'; tab?: 'appearance' | 'audio' | 'notifications' | 'account' }
  | { type: 'analytics'; serverId: number }
  | { type: 'serverInfo'; serverId: number }
  | { type: 'userProfile'; clientId: number; x?: number; y?: number }
  | { type: 'help' }
  | { type: 'confirm'; title: string; message: string; confirmLabel: string; danger?: boolean; onConfirm: () => void };

export interface ContextMenuItem {
  id: string;
  label: string;
  disabled?: boolean;
  danger?: boolean;
  dividerBefore?: boolean;
  onClick: () => void;
}

export interface ContextMenuState {
  x: number;
  y: number;
  items: ContextMenuItem[];
}

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
  createdAt: string;
}

export interface PermissionDefinition {
  perm_name: string;
  label: string;
  description: string;
  scope: 'SERVER' | 'CHANNEL' | 'BOTH';
  isBoolean: boolean;
}
