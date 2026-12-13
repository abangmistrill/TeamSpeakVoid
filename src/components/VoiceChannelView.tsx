import React, { useState } from 'react';
import {
  FolderOpen,
  Headphones,
  Lock,
  LogOut,
  Mic,
  MicOff,
  Music,
  PanelRight,
  Radio,
  Settings2,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useVoipStore } from '../hooks/useVoipStore';
import { getChannelActiveClients } from '../utils/databaseEngine';
import { canSpeakInChannel, getClientTalkPower, getPrimaryRoleLabel } from '../utils/permissions';
import { AvatarBadge } from './AvatarBadge';
import { TextChannelView } from './TextChannelView';

export const VoiceChannelView: React.FC<{
  showMembers?: boolean;
  onToggleMembers?: () => void;
}> = ({ showMembers, onToggleMembers }) => {
  const {
    db,
    serverMeta,
    channelPasswords,
    connectedServerId,
    selectedServerId,
    selectedChannelId,
    currentChannelId,
    currentClientId,
    audioState,
    whisperTargetId,
    setWhisperTargetId,
    joinVoiceChannel,
    leaveVoiceChannel,
    connectToServer,
    setActiveModal,
    settings,
  } = useVoipStore();

  const [viewTab, setViewTab] = useState<'split' | 'voice' | 'chat'>('split');

  const serverId = selectedServerId ?? connectedServerId ?? db.virtual_server[0]?.server_id;
  const server = db.virtual_server.find((s) => s.server_id === serverId);
  const channel =
    db.channel.find((c) => c.channel_id === selectedChannelId && c.server_id === serverId) ??
    db.channel.find((c) => c.server_id === serverId);

  if (!server || !channel) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 text-xs text-[var(--ts-text-secondary)]">
        No channel selected. Choose a channel from the tree or create one.
      </div>
    );
  }

  const isConnectedToServer = connectedServerId === server.server_id;
  const isInThisVoiceChannel = isConnectedToServer && currentChannelId === channel.channel_id;
  const occupants = getChannelActiveClients(db, channel.channel_id);
  const filesCount = db.channel_file.filter((f) => f.channel_id === channel.channel_id).length;
  const isPassworded = Boolean(channelPasswords[channel.channel_id]);
  const codecName = channel.codec === 5 ? 'Opus Music' : 'Opus Voice';

  return (
    <main className="flex-1 min-w-0 min-h-0 flex flex-col bg-[var(--ts-bg-main)]">
      {/* Channel Header */}
      <div className="px-5 py-3 border-b border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {channel.codec === 5 ? (
              <Music className="w-4 h-4 text-[#68B9FF] shrink-0" />
            ) : (
              <Volume2 className="w-4 h-4 text-[#4C8DFF] shrink-0" />
            )}
            <h1 className="text-sm font-semibold text-[var(--ts-text-primary)] truncate">
              {channel.channel_name}
            </h1>
            {isPassworded && (
              <span title="Password Protected">
                <Lock className="w-3.5 h-3.5 text-[#F5B942]" />
              </span>
            )}
            {channel.needed_talk_power > 0 && (
              <span className="text-[11px] font-mono-data text-[#F5B942] flex items-center gap-1">
                <Shield className="w-3 h-3" />
                TP {channel.needed_talk_power}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--ts-text-secondary)] mt-0.5 truncate">
            {channel.channel_topic || `Voice & text channel on ${server.server_name}`}
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* View Mode Switcher */}
          <div className="hidden sm:flex items-center h-8 p-0.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[11px]">
            {(
              [
                { id: 'split', label: 'Split' },
                { id: 'voice', label: 'Voice' },
                { id: 'chat', label: 'Chat' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewTab(tab.id)}
                className={`h-full px-2.5 rounded-md font-medium whitespace-nowrap transition-colors focus-visible:outline-none cursor-pointer ${
                  viewTab === tab.id
                    ? 'bg-[var(--ts-bg-panel)] text-[var(--ts-text-primary)] shadow-sm'
                    : 'text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setActiveModal({ type: 'files', channelId: channel.channel_id })}
            className="h-8 px-2.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#4C8DFF]/60 text-xs font-medium text-[var(--ts-text-primary)] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            title="Open Channel File Browser"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#4C8DFF]" />
            <span>Files ({filesCount})</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveModal({
                type: 'channel',
                mode: 'edit',
                serverId: server.server_id,
                channelId: channel.channel_id,
              })
            }
            className="w-8 h-8 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/60 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            title="Channel Settings"
            aria-label="Channel Settings"
          >
            <Settings2 className="w-3.5 h-3.5" />
          </button>

          {onToggleMembers && (
            <button
              type="button"
              onClick={onToggleMembers}
              className={`hidden xl:flex w-8 h-8 rounded-lg border items-center justify-center shrink-0 transition-colors cursor-pointer ${
                showMembers
                  ? 'border-[#4C8DFF]/50 bg-[#4C8DFF]/15 text-[#68B9FF]'
                  : 'border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)]'
              }`}
              title={showMembers ? 'Hide Members Panel' : 'Show Members Panel'}
              aria-label="Toggle Members Panel"
            >
              <PanelRight className="w-3.5 h-3.5" />
            </button>
          )}

          {!isConnectedToServer ? (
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
              className="h-8 px-3 rounded-lg bg-[#4C8DFF] hover:bg-[#3A7DF0] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Connect to Server
            </button>
          ) : !isInThisVoiceChannel ? (
            <button
              type="button"
              onClick={() => joinVoiceChannel(channel.channel_id)}
              className="h-8 px-3 rounded-lg bg-[#38C77B] hover:bg-[#2EB56D] text-[#0D1A12] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Headphones className="w-3.5 h-3.5" />
              <span>Join Voice</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={leaveVoiceChannel}
              className="h-8 px-3 rounded-lg border border-[#38C77B]/40 bg-[#38C77B]/12 hover:bg-[#E45B65]/15 hover:border-[#E45B65]/50 hover:text-[#E45B65] text-[#38C77B] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer group"
              title="Leave current voice channel"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Leave Voice</span>
            </button>
          )}
        </div>
      </div>

      {/* Technical Channel Spec Strip */}
      <div className="px-5 py-1.5 border-b border-[var(--ts-border)] bg-[var(--ts-bg-sidebar)] flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-[var(--ts-text-secondary)]">
        <span>
          Codec: <strong className="text-[var(--ts-text-primary)] font-medium">{codecName}</strong> (Quality{' '}
          <span className="font-mono-data">{channel.codec_quality}/10</span>)
        </span>
        <span>
          Capacity:{' '}
          <span className="font-mono-data text-[var(--ts-text-primary)]">
            {occupants.length} / {channel.max_clients}
          </span>
        </span>
        <span>
          Needed Talk Power:{' '}
          <span className="font-mono-data text-[var(--ts-text-primary)]">
            {channel.needed_talk_power}
          </span>
        </span>
        <span>
          Protection:{' '}
          <span className="text-[var(--ts-text-primary)]">
            {isPassworded ? 'Password Locked' : 'Open'}
          </span>
        </span>
        {whisperTargetId && (
          <button
            type="button"
            onClick={() => setWhisperTargetId(null)}
            className="text-[#68B9FF] hover:underline flex items-center gap-1 cursor-pointer ml-auto"
          >
            <Radio className="w-3 h-3" />
            <span>
              Whispering to {db.client.find((c) => c.client_id === whisperTargetId)?.nickname} (Clear)
            </span>
          </button>
        )}
      </div>

      {/* Main Content Split: Voice Participants + Channel Chat */}
      <div className="flex-1 min-h-0 flex flex-col">
        {viewTab !== 'chat' && (
          <section
            className={`${
              viewTab === 'split' ? 'max-h-[46%] min-h-[180px]' : 'flex-1'
            } overflow-y-auto p-4 border-b border-[var(--ts-border)]`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-semibold text-[var(--ts-text-secondary)] uppercase tracking-wider">
                Voice Participants ({occupants.length})
              </div>
              {isInThisVoiceChannel && (
                <div className="text-[11px] text-[var(--ts-text-secondary)]">
                  Simulated Opus Audio Engine · Click a member to inspect or whisper
                </div>
              )}
            </div>

            {occupants.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {occupants.map((member) => {
                  const ua = audioState[member.client_id] ?? {
                    micMuted: false,
                    deafened: false,
                    speaking: false,
                    awayMessage: null,
                  };
                  const isSpeaking = ua.speaking && !ua.micMuted && !ua.deafened;
                  const isMe = member.client_id === currentClientId;
                  const role = getPrimaryRoleLabel(db, member);
                  const talkPower = getClientTalkPower(db, member.client_id);
                  const allowedSpeak = canSpeakInChannel(db, member.client_id, channel);
                  const isWhisperTarget = whisperTargetId === member.client_id;

                  return (
                    <div
                      key={member.client_id}
                      onClick={() => setActiveModal({ type: 'userProfile', clientId: member.client_id })}
                      className={`p-3 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSpeaking
                          ? 'bg-[#38C77B]/10 border-[#38C77B]/60 shadow-[0_0_12px_rgba(56,199,123,0.12)]'
                          : 'bg-[var(--ts-bg-secondary)] border-[var(--ts-border)] hover:border-[#4C8DFF]/50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AvatarBadge
                          nickname={member.nickname}
                          size="md"
                          speaking={isSpeaking}
                          colorSeed={member.client_id}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-xs font-semibold truncate ${
                                isMe ? 'text-[#68B9FF]' : 'text-[var(--ts-text-primary)]'
                              }`}
                            >
                              {member.nickname}
                            </span>
                            {isMe && (
                              <span className="text-[10px] text-[var(--ts-text-secondary)]">(You)</span>
                            )}
                          </div>
                          <div className="text-[11px] text-[var(--ts-text-secondary)] flex items-center gap-1.5 truncate">
                            <span>{role}</span>
                            <span>·</span>
                            <span className="font-mono-data">TP {talkPower}</span>
                            {!allowedSpeak && (
                              <span className="text-[#F5B942]">· Muted by Channel</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!isMe && isInThisVoiceChannel && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setWhisperTargetId(isWhisperTarget ? null : member.client_id);
                            }}
                            title={isWhisperTarget ? 'Stop Whispering' : 'Whisper to Client (Algo-02)'}
                            className={`h-7 px-2 rounded-md border text-[11px] font-medium flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer ${
                              isWhisperTarget
                                ? 'bg-[#4C8DFF]/20 border-[#4C8DFF] text-[#68B9FF]'
                                : 'border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/50'
                            }`}
                          >
                            <Radio className="w-3 h-3" />
                            <span>{isWhisperTarget ? 'Whispering' : 'Whisper'}</span>
                          </button>
                        )}

                        {ua.micMuted ? (
                          <span title="Microphone Muted">
                            <MicOff className="w-4 h-4 text-[#E45B65]" />
                          </span>
                        ) : (
                          <span title={isSpeaking ? 'Speaking' : 'Microphone Ready'}>
                            <Mic
                              className={`w-4 h-4 ${
                                isSpeaking ? 'text-[#38C77B]' : 'text-[var(--ts-text-secondary)]'
                              }`}
                            />
                          </span>
                        )}

                        {ua.deafened ? (
                          <span title="Deafened">
                            <VolumeX className="w-4 h-4 text-[#E45B65]" />
                          </span>
                        ) : (
                          <span title="Audio Active">
                            <Headphones className="w-4 h-4 text-[var(--ts-text-secondary)]" />
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 rounded-lg border border-dashed border-[var(--ts-border)] text-center space-y-2">
                <Headphones className="w-6 h-6 text-[var(--ts-text-secondary)] mx-auto" />
                <div className="text-xs font-medium text-[var(--ts-text-primary)]">
                  No members currently connected to "{channel.channel_name}"
                </div>
                <p className="text-[11px] text-[var(--ts-text-secondary)]">
                  {isConnectedToServer
                    ? 'Click "Join Voice Channel" above or double-click the channel in the tree to enter.'
                    : 'Connect to the server to join this voice channel and start transmitting.'}
                </p>
              </div>
            )}
          </section>
        )}

        {/* Integrated Channel Text Chat */}
        {viewTab !== 'voice' && <TextChannelView channelId={channel.channel_id} />}
      </div>
    </main>
  );
};
