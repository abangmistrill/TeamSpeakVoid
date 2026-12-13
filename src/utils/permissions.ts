import {
  Channel,
  Client,
  DatabaseState,
  PermissionDefinition,
  ServerGroup,
} from '../types/teamspeak';

export const PERMISSION_CATALOG: PermissionDefinition[] = [
  {
    perm_name: 'i_client_talk_power',
    label: 'Client Talk Power',
    description: 'Numeric power required to speak in moderated voice channels (compared against needed_talk_power).',
    scope: 'BOTH',
    isBoolean: false,
  },
  {
    perm_name: 'i_channel_join_power',
    label: 'Channel Join Power',
    description: 'Permission power to enter passworded or restricted voice channels.',
    scope: 'BOTH',
    isBoolean: false,
  },
  {
    perm_name: 'i_channel_create_power',
    label: 'Channel Create Power',
    description: 'Power required to create permanent channels or nested sub-channels.',
    scope: 'BOTH',
    isBoolean: false,
  },
  {
    perm_name: 'i_permission_modify_power',
    label: 'Permission Modify Power',
    description: 'Maximum permission power value an administrator or moderator may assign or modify.',
    scope: 'SERVER',
    isBoolean: false,
  },
  {
    perm_name: 'i_group_modify_power',
    label: 'Group Modify Power',
    description: 'Power required to create, edit, or delete server and channel groups.',
    scope: 'SERVER',
    isBoolean: false,
  },
  {
    perm_name: 'i_client_kick_from_server_power',
    label: 'Client Kick Power',
    description: 'Authority to kick connected clients from channels or the virtual server.',
    scope: 'SERVER',
    isBoolean: false,
  },
  {
    perm_name: 'i_client_ban_power',
    label: 'Client Ban Power',
    description: 'Authority to add or remove IP and Unique ID ban rules.',
    scope: 'SERVER',
    isBoolean: false,
  },
  {
    perm_name: 'b_channel_create_permanent',
    label: 'Create Permanent Channels',
    description: 'Allows creating permanent top-level channels.',
    scope: 'SERVER',
    isBoolean: true,
  },
  {
    perm_name: 'b_channel_create_child',
    label: 'Create Sub-Channels',
    description: 'Allows creating child sub-channels inside an existing parent channel.',
    scope: 'BOTH',
    isBoolean: true,
  },
  {
    perm_name: 'b_ft_upload_files',
    label: 'Upload Channel Files',
    description: 'Allows uploading attachments, avatars, and icons to the Channel File Browser.',
    scope: 'BOTH',
    isBoolean: true,
  },
  {
    perm_name: 'b_ft_delete_files',
    label: 'Delete Channel Files',
    description: 'Allows deleting files uploaded to channels.',
    scope: 'BOTH',
    isBoolean: true,
  },
  {
    perm_name: 'b_client_mute_others',
    label: 'Mute / Move Clients',
    description: 'Allows muting microphones or moving clients between voice channels.',
    scope: 'BOTH',
    isBoolean: true,
  },
];

export function getClientGroups(db: DatabaseState, clientId: number): ServerGroup[] {
  const groupIds = new Set(
    db.client_server_group.filter((csg) => csg.client_id === clientId).map((csg) => csg.group_id)
  );
  return db.server_group.filter((g) => groupIds.has(g.group_id));
}

/**
 * Resolves effective permission using DPSI Query Q-TS-03 / Report Query Q11:
 * COALESCE(client_permission.perm_value, MAX(group_permission.perm_value))
 */
export function getEffectivePermission(
  db: DatabaseState,
  clientId: number,
  permName: string
): number {
  const override = db.client_permission.find(
    (cp) => cp.client_id === clientId && cp.perm_name === permName
  );
  if (override) {
    return override.perm_value;
  }

  const groupIds = db.client_server_group
    .filter((csg) => csg.client_id === clientId)
    .map((csg) => csg.group_id);

  const matchingPerms = db.group_permission.filter(
    (gp) => groupIds.includes(gp.group_id) && gp.perm_name === permName
  );

  if (matchingPerms.length === 0) return 0;
  return Math.max(...matchingPerms.map((p) => p.perm_value));
}

export function getClientTalkPower(db: DatabaseState, clientId: number): number {
  return getEffectivePermission(db, clientId, 'i_client_talk_power');
}

export function canSpeakInChannel(
  db: DatabaseState,
  clientId: number,
  channel: Channel | undefined
): boolean {
  if (!channel) return false;
  return getClientTalkPower(db, clientId) >= channel.needed_talk_power;
}

export function canCreateChannel(db: DatabaseState, clientId: number): boolean {
  const hasPermFlag =
    getEffectivePermission(db, clientId, 'b_channel_create_permanent') >= 1 ||
    getEffectivePermission(db, clientId, 'b_channel_create_child') >= 1;
  const power = getEffectivePermission(db, clientId, 'i_channel_create_power');
  return hasPermFlag || power >= 50;
}

export function canUploadFile(db: DatabaseState, clientId: number): boolean {
  return getEffectivePermission(db, clientId, 'b_ft_upload_files') >= 1;
}

export function canDeleteFile(db: DatabaseState, clientId: number, fileOwnerId: number): boolean {
  if (fileOwnerId === clientId) return true;
  return getEffectivePermission(db, clientId, 'b_ft_delete_files') >= 1;
}

export function canManagePermissions(db: DatabaseState, clientId: number): boolean {
  return getEffectivePermission(db, clientId, 'i_permission_modify_power') >= 50;
}

export function canKickClient(db: DatabaseState, actorId: number, targetId: number): boolean {
  if (actorId === targetId) return false;
  return getEffectivePermission(db, actorId, 'i_client_kick_from_server_power') >= 50;
}

export function canBanClient(db: DatabaseState, actorId: number, targetId: number): boolean {
  if (actorId === targetId) return false;
  return getEffectivePermission(db, actorId, 'i_client_ban_power') >= 50;
}

export function canMuteOrMove(db: DatabaseState, actorId: number): boolean {
  return (
    getEffectivePermission(db, actorId, 'b_client_mute_others') >= 1 ||
    getEffectivePermission(db, actorId, 'i_client_kick_from_server_power') >= 50
  );
}

export function getPrimaryRoleLabel(db: DatabaseState, client: Client): string {
  const groups = getClientGroups(db, client.client_id);
  const serverGroups = groups.filter((g) => g.group_type === 'SERVER');
  if (serverGroups.length > 0) return serverGroups[0].group_name;
  if (groups.length > 0) return groups[0].group_name;
  return 'Guest';
}
