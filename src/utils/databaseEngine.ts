import {
  BanRule,
  Channel,
  Client,
  ClientSession,
  DatabaseState,
  VirtualServer,
} from '../types/teamspeak';

export interface AuthAttemptInput {
  serverId: number;
  nickname: string;
  uniqueId: string;
  ipAddress: string;
  password?: string;
}

export type AuthAttemptOutcome =
  | {
      ok: true;
      client: Client;
      session: ClientSession;
      token: string;
    }
  | {
      ok: false;
      result: 'REJECTED_BAN' | 'REJECTED_FULL' | 'WRONG_PASSWORD';
      reason: string;
      session?: ClientSession;
    };

export function formatSqlDateTime(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function getServerOnlineClients(db: DatabaseState, serverId: number): Client[] {
  return db.client.filter((c) => c.server_id === serverId && c.status === 'ACTIVE');
}

export function getChannelActiveClients(db: DatabaseState, channelId: number): Client[] {
  return db.client.filter((c) => c.channel_id === channelId && c.status === 'ACTIVE');
}

export function sortChannelsHierarchically(channels: Channel[]): Channel[] {
  // Mirrors Report Query 4.8 hierarchy ordering: parents first, then their children
  const sorted: Channel[] = [];
  const topLevel = channels
    .filter((c) => c.parent_channel_id === null)
    .sort((a, b) => a.channel_id - b.channel_id);

  for (const parent of topLevel) {
    sorted.push(parent);
    const children = channels
      .filter((c) => c.parent_channel_id === parent.channel_id)
      .sort((a, b) => a.channel_id - b.channel_id);
    for (const child of children) {
      sorted.push(child);
    }
  }

  // Catch any orphaned subchannels safely
  for (const ch of channels) {
    if (!sorted.some((s) => s.channel_id === ch.channel_id)) {
      sorted.push(ch);
    }
  }
  return sorted;
}

/**
 * Implements DPSI Algo-01: VirtualServer.authenticateClient
 * 1. Check Ban_Rule (Q-TS-05)
 * 2. Check max_clients slot (Q-TS-06)
 * 3. Check server_password
 * 4. Register/activate client & create session_token
 */
export function simulateAuthenticateClient(
  db: DatabaseState,
  input: AuthAttemptInput
): AuthAttemptOutcome {
  const server: VirtualServer | undefined = db.virtual_server.find(
    (s) => s.server_id === input.serverId
  );
  if (!server) {
    return {
      ok: false,
      result: 'WRONG_PASSWORD',
      reason: 'Server unavailable or unreachable.',
    };
  }

  // Step 1: checkBan (Q-TS-05)
  const banMatch: BanRule | undefined = db.ban_rule.find(
    (b) =>
      b.server_id === server.server_id &&
      ((b.client_unique_id && b.client_unique_id === input.uniqueId) ||
        (b.ip_address && b.ip_address === input.ipAddress))
  );

  const nowStr = formatSqlDateTime();
  const nextSessionId =
    db.client_session.reduce((max, s) => Math.max(max, s.session_id), 0) + 1;

  const existingClient = db.client.find(
    (c) => c.server_id === server.server_id && c.client_unique_id === input.uniqueId
  );

  if (banMatch) {
    return {
      ok: false,
      result: 'REJECTED_BAN',
      reason: `Banned from server: ${banMatch.reason}`,
      session: existingClient
        ? {
            session_id: nextSessionId,
            client_id: existingClient.client_id,
            server_id: server.server_id,
            connect_time: nowStr,
            disconnect_time: nowStr,
            connection_result: 'REJECTED_BAN',
            disconnect_reason: null,
            ip_address: input.ipAddress,
            voice_seconds: 0,
          }
        : undefined,
    };
  }

  // Step 2: checkSlot (Q-TS-06)
  const activeCount = db.client.filter(
    (c) =>
      c.server_id === server.server_id &&
      c.status === 'ACTIVE' &&
      c.client_unique_id !== input.uniqueId
  ).length;

  if (activeCount >= server.max_clients) {
    return {
      ok: false,
      result: 'REJECTED_FULL',
      reason: `Server is full (${activeCount}/${server.max_clients} clients connected).`,
      session: existingClient
        ? {
            session_id: nextSessionId,
            client_id: existingClient.client_id,
            server_id: server.server_id,
            connect_time: nowStr,
            disconnect_time: nowStr,
            connection_result: 'REJECTED_FULL',
            disconnect_reason: null,
            ip_address: input.ipAddress,
            voice_seconds: 0,
          }
        : undefined,
    };
  }

  // Step 3: Password verification
  if (server.server_password && server.server_password !== (input.password ?? '')) {
    return {
      ok: false,
      result: 'WRONG_PASSWORD',
      reason: 'Invalid server password. Please verify credentials and try again.',
      session: existingClient
        ? {
            session_id: nextSessionId,
            client_id: existingClient.client_id,
            server_id: server.server_id,
            connect_time: nowStr,
            disconnect_time: nowStr,
            connection_result: 'WRONG_PASSWORD',
            disconnect_reason: null,
            ip_address: input.ipAddress,
            voice_seconds: 0,
          }
        : undefined,
    };
  }

  // Step 4: Register client & create session token
  const lobbyChannel =
    db.channel.find((c) => c.server_id === server.server_id && c.parent_channel_id === null) ??
    db.channel.find((c) => c.server_id === server.server_id);

  const token = `ts_tok_${Math.random().toString(36).slice(2, 12)}`;
  const nextClientId = db.client.reduce((max, c) => Math.max(max, c.client_id), 0) + 1;

  const client: Client = existingClient
    ? {
        ...existingClient,
        nickname: input.nickname.trim() || existingClient.nickname,
        ip_address: input.ipAddress,
        session_token: token,
        status: 'ACTIVE',
        channel_id: existingClient.channel_id ?? lobbyChannel?.channel_id ?? null,
      }
    : {
        client_id: nextClientId,
        server_id: server.server_id,
        channel_id: lobbyChannel?.channel_id ?? null,
        client_unique_id: input.uniqueId,
        nickname: input.nickname.trim() || 'GuestUser',
        ip_address: input.ipAddress,
        session_token: token,
        status: 'ACTIVE',
        registered_at: nowStr,
      };

  const session: ClientSession = {
    session_id: nextSessionId,
    client_id: client.client_id,
    server_id: server.server_id,
    connect_time: nowStr,
    disconnect_time: null,
    connection_result: 'SUCCESS',
    disconnect_reason: null,
    ip_address: input.ipAddress,
    voice_seconds: 0,
  };

  return { ok: true, client, session, token };
}

export function computeSessionDurationMinutes(session: ClientSession): number | null {
  if (!session.disconnect_time) return null;
  const start = new Date(session.connect_time.replace(' ', 'T')).getTime();
  const end = new Date(session.disconnect_time.replace(' ', 'T')).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  return Math.max(0, Math.round((end - start) / 60000));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function formatDurationSeconds(sec: number): string {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${rem}s`;
  return `${rem}s`;
}
