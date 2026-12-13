import React, { useMemo, useState } from 'react';
import { AlertCircle, Plus, Search, Shield, Trash2, Users } from 'lucide-react';
import { useVoipStore } from '../../hooks/useVoipStore';
import { GroupType } from '../../types/teamspeak';
import { PERMISSION_CATALOG } from '../../utils/permissions';
import { ModalBackdrop } from './ModalBackdrop';

export const PermissionsModal: React.FC<{
  serverId: number;
  initialGroupId?: number;
  onClose: () => void;
}> = ({ serverId, initialGroupId, onClose }) => {
  const {
    db,
    createGroup,
    renameGroup,
    deleteGroup,
    toggleGroupMember,
    setGroupPermissionValue,
    setClientPermissionOverride,
    removeClientPermissionOverride,
    addToast,
  } = useVoipStore();

  const groups = useMemo(
    () => db.server_group.filter((g) => g.server_id === serverId),
    [db.server_group, serverId]
  );
  const serverGroups = groups.filter((g) => g.group_type === 'SERVER');
  const channelGroups = groups.filter((g) => g.group_type === 'CHANNEL');
  const serverClients = db.client.filter((c) => c.server_id === serverId);

  const [tabMode, setTabMode] = useState<'groups' | 'clientOverrides'>('groups');
  const [selectedGroupId, setSelectedGroupId] = useState<number>(
    initialGroupId ?? serverGroups[0]?.group_id ?? groups[0]?.group_id ?? 0
  );
  const [selectedClientId, setSelectedClientId] = useState<number>(
    serverClients[0]?.client_id ?? 1
  );
  const [permSearch, setPermSearch] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupType, setNewGroupType] = useState<GroupType>('SERVER');
  const [editingGroupName, setEditingGroupName] = useState('');
  const [showMembersDrawer, setShowMembersDrawer] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const activeGroup = groups.find((g) => g.group_id === selectedGroupId) ?? groups[0];

  const groupMemberIds = useMemo(
    () =>
      new Set(
        db.client_server_group
          .filter((csg) => csg.group_id === activeGroup?.group_id)
          .map((csg) => csg.client_id)
      ),
    [db.client_server_group, activeGroup?.group_id]
  );

  const filteredPermissions = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    return PERMISSION_CATALOG.filter((p) => {
      if (tabMode === 'groups' && activeGroup) {
        if (activeGroup.group_type === 'CHANNEL' && p.scope === 'SERVER') return false;
      }
      if (!q) return true;
      return (
        p.perm_name.toLowerCase().includes(q) ||
        p.label.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [permSearch, tabMode, activeGroup]);

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const res = createGroup(serverId, newGroupName, newGroupType);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Unable to create group.');
      return;
    }
    setNewGroupName('');
  };

  const handleValueChange = (permName: string, rawVal: number) => {
    setErrorMsg('');
    if (tabMode === 'groups' && activeGroup) {
      const res = setGroupPermissionValue(activeGroup.group_id, permName, rawVal);
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Permission update rejected.');
      } else {
        addToast('Permission Updated', `${activeGroup.group_name}: ${permName} = ${rawVal}`, 'success');
      }
    } else if (tabMode === 'clientOverrides') {
      const res = setClientPermissionOverride(selectedClientId, permName, rawVal);
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Override rejected.');
      } else {
        addToast('Client Override Saved', `${permName} = ${rawVal}`, 'success');
      }
    }
  };

  return (
    <ModalBackdrop
      title="Server Groups & Permissions"
      subtitle="UI-TS-05 · UC-TS-05 Dual Permission Engine (Server Groups, Channel Groups & Client Overrides)"
      maxWidth="max-w-4xl"
      onClose={onClose}
    >
      <div className="flex flex-col h-[70vh] min-h-[460px]">
        {/* Mode Tabs */}
        <div className="px-5 py-2.5 border-b border-[var(--ts-border)] bg-[var(--ts-bg-main)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setTabMode('groups');
                setErrorMsg('');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                tabMode === 'groups'
                  ? 'bg-[#4C8DFF] text-white'
                  : 'text-[var(--ts-text-secondary)] hover:bg-[var(--ts-hover)]'
              }`}
            >
              Server & Channel Groups
            </button>
            <button
              type="button"
              onClick={() => {
                setTabMode('clientOverrides');
                setErrorMsg('');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                tabMode === 'clientOverrides'
                  ? 'bg-[#4C8DFF] text-white'
                  : 'text-[var(--ts-text-secondary)] hover:bg-[var(--ts-hover)]'
              }`}
            >
              Client Overrides (client_permission)
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--ts-text-secondary)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={permSearch}
              onChange={(e) => setPermSearch(e.target.value)}
              placeholder="Filter permission name..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] text-[var(--ts-text-primary)] w-56"
            />
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {/* Left Column: Separate Server Groups & Channel Groups OR Client List */}
          <div className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-[var(--ts-border)] bg-[var(--ts-bg-sidebar)] p-3 flex flex-col gap-3 overflow-y-auto">
            {tabMode === 'groups' ? (
              <>
                <div>
                  <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ts-text-secondary)]">
                    Server Groups ({serverGroups.length})
                  </div>
                  <div className="space-y-0.5">
                    {serverGroups.map((g) => {
                      const count = db.client_server_group.filter((x) => x.group_id === g.group_id).length;
                      return (
                        <button
                          key={g.group_id}
                          type="button"
                          onClick={() => {
                            setSelectedGroupId(g.group_id);
                            setEditingGroupName(g.group_name);
                            setErrorMsg('');
                          }}
                          className={`w-full px-2.5 py-1.5 rounded-md text-xs flex items-center justify-between cursor-pointer ${
                            activeGroup?.group_id === g.group_id
                              ? 'bg-[var(--ts-selected)] text-[#4C8DFF] font-semibold'
                              : 'text-[var(--ts-text-primary)] hover:bg-[var(--ts-hover)]'
                          }`}
                        >
                          <span className="truncate">{g.group_name}</span>
                          <span className="text-[10px] font-mono-data text-[var(--ts-text-secondary)]">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ts-text-secondary)]">
                    Channel Groups ({channelGroups.length})
                  </div>
                  <div className="space-y-0.5">
                    {channelGroups.map((g) => {
                      const count = db.client_server_group.filter((x) => x.group_id === g.group_id).length;
                      return (
                        <button
                          key={g.group_id}
                          type="button"
                          onClick={() => {
                            setSelectedGroupId(g.group_id);
                            setEditingGroupName(g.group_name);
                            setErrorMsg('');
                          }}
                          className={`w-full px-2.5 py-1.5 rounded-md text-xs flex items-center justify-between cursor-pointer ${
                            activeGroup?.group_id === g.group_id
                              ? 'bg-[var(--ts-selected)] text-[#4C8DFF] font-semibold'
                              : 'text-[var(--ts-text-primary)] hover:bg-[var(--ts-hover)]'
                          }`}
                        >
                          <span className="truncate">{g.group_name}</span>
                          <span className="text-[10px] font-mono-data text-[var(--ts-text-secondary)]">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Create Group Form */}
                <form onSubmit={handleCreateGroup} className="pt-2 border-t border-[var(--ts-border)] space-y-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ts-text-secondary)]">
                    Create New Group
                  </div>
                  <input
                    type="text"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="Group name..."
                    className="w-full px-2.5 py-1.5 text-xs rounded border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
                  />
                  <div className="flex gap-1.5">
                    <select
                      value={newGroupType}
                      onChange={(e) => setNewGroupType(e.target.value as GroupType)}
                      className="flex-1 px-2 py-1 text-xs rounded border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
                    >
                      <option value="SERVER">SERVER</option>
                      <option value="CHANNEL">CHANNEL</option>
                    </select>
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded bg-[#4C8DFF] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add</span>
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div>
                <div className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--ts-text-secondary)]">
                  Select Client ({serverClients.length})
                </div>
                <div className="space-y-0.5">
                  {serverClients.map((cl) => {
                    const overrides = db.client_permission.filter(
                      (cp) => cp.client_id === cl.client_id
                    ).length;
                    return (
                      <button
                        key={cl.client_id}
                        type="button"
                        onClick={() => setSelectedClientId(cl.client_id)}
                        className={`w-full px-2.5 py-1.5 rounded-md text-xs flex items-center justify-between cursor-pointer ${
                          selectedClientId === cl.client_id
                            ? 'bg-[var(--ts-selected)] text-[#4C8DFF] font-semibold'
                            : 'text-[var(--ts-text-primary)] hover:bg-[var(--ts-hover)]'
                        }`}
                      >
                        <span className="truncate">{cl.nickname}</span>
                        {overrides > 0 && (
                          <span className="text-[10px] font-mono-data text-[#F5B942]">
                            {overrides} ovr
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Permission Matrix & Members Assignment */}
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {tabMode === 'groups' && activeGroup && (
              <div className="px-4 py-2.5 border-b border-[var(--ts-border)] bg-[var(--ts-bg-panel)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#4C8DFF]" />
                  <input
                    type="text"
                    value={editingGroupName || activeGroup.group_name}
                    onChange={(e) => setEditingGroupName(e.target.value)}
                    onBlur={() => {
                      if (editingGroupName.trim() && editingGroupName !== activeGroup.group_name) {
                        renameGroup(activeGroup.group_id, editingGroupName);
                      }
                    }}
                    className="px-2 py-0.5 text-xs font-semibold rounded border border-transparent hover:border-[var(--ts-border)] focus:border-[#4C8DFF] bg-transparent text-[var(--ts-text-primary)]"
                  />
                  <span className="text-[10px] font-mono-data text-[var(--ts-text-secondary)]">
                    {activeGroup.group_type}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowMembersDrawer((v) => !v)}
                    className="px-2.5 py-1 rounded border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-xs text-[var(--ts-text-primary)] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-[#38C77B]" />
                    <span>Members ({groupMemberIds.size})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteGroup(activeGroup.group_id)}
                    className="p-1.5 rounded border border-[var(--ts-border)] text-[#E45B65] hover:bg-[#E45B65]/12 cursor-pointer"
                    title="Delete Group"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="mx-4 mt-3 p-2.5 rounded-lg border border-[#E45B65]/40 bg-[#E45B65]/10 text-xs text-[#E45B65] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Group Member Assignment Panel */}
            {tabMode === 'groups' && showMembersDrawer && activeGroup && (
              <div className="mx-4 mt-3 p-3 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] space-y-2">
                <div className="text-xs font-semibold text-[var(--ts-text-primary)]">
                  Assign Clients to "{activeGroup.group_name}"
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {serverClients.map((cl) => {
                    const isMember = groupMemberIds.has(cl.client_id);
                    return (
                      <button
                        key={cl.client_id}
                        type="button"
                        onClick={() => toggleGroupMember(activeGroup.group_id, cl.client_id)}
                        className={`px-2.5 py-1 rounded border text-xs cursor-pointer ${
                          isMember
                            ? 'bg-[#38C77B]/15 border-[#38C77B] text-[#38C77B] font-medium'
                            : 'bg-[var(--ts-bg-main)] border-[var(--ts-border)] text-[var(--ts-text-secondary)]'
                        }`}
                      >
                        {isMember ? '✓ ' : '+ '}
                        {cl.nickname}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Permission Matrix Table */}
            <div className="flex-1 overflow-y-auto p-4">
              <table className="w-full text-xs text-left border border-[var(--ts-border)] rounded-lg overflow-hidden">
                <thead className="bg-[var(--ts-bg-sidebar)] text-[11px] text-[var(--ts-text-secondary)]">
                  <tr>
                    <th className="px-3 py-2 font-medium">Permission</th>
                    <th className="px-3 py-2 font-medium">Scope</th>
                    <th className="px-3 py-2 font-medium text-right">Value / State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ts-border)]">
                  {filteredPermissions.map((perm) => {
                    const groupPerm =
                      tabMode === 'groups' && activeGroup
                        ? db.group_permission.find(
                            (gp) => gp.group_id === activeGroup.group_id && gp.perm_name === perm.perm_name
                          )
                        : undefined;

                    const clientOverride =
                      tabMode === 'clientOverrides'
                        ? db.client_permission.find(
                            (cp) => cp.client_id === selectedClientId && cp.perm_name === perm.perm_name
                          )
                        : undefined;

                    const currentVal =
                      tabMode === 'groups'
                        ? groupPerm?.perm_value ?? 0
                        : clientOverride?.perm_value ?? '';

                    return (
                      <tr key={perm.perm_name} className="hover:bg-[var(--ts-hover)]">
                        <td className="px-3 py-2.5">
                          <div className="font-mono-data font-medium text-[var(--ts-text-primary)]">
                            {perm.perm_name}
                          </div>
                          <div className="text-[11px] text-[var(--ts-text-secondary)] mt-0.5">
                            {perm.description}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-[11px] text-[var(--ts-text-secondary)] font-mono-data">
                          {perm.scope}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {perm.isBoolean ? (
                            <div className="inline-flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={Number(currentVal) >= 1}
                                onChange={(e) =>
                                  handleValueChange(perm.perm_name, e.target.checked ? 1 : 0)
                                }
                                className="w-4 h-4 accent-[#4C8DFF] cursor-pointer"
                              />
                              {tabMode === 'clientOverrides' && clientOverride && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeClientPermissionOverride(selectedClientId, perm.perm_name)
                                  }
                                  className="text-[10px] text-[#E45B65] hover:underline cursor-pointer"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={currentVal}
                                placeholder="—"
                                onChange={(e) =>
                                  handleValueChange(perm.perm_name, Number(e.target.value))
                                }
                                className="w-16 px-2 py-1 text-xs text-right font-mono-data rounded border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
                              />
                              {tabMode === 'clientOverrides' && clientOverride && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    removeClientPermissionOverride(selectedClientId, perm.perm_name)
                                  }
                                  className="text-[10px] text-[#E45B65] hover:underline cursor-pointer"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </ModalBackdrop>
  );
};
