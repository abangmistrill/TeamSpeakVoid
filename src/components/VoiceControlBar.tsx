import React from 'react';
import {
  Headphones,
  LogOut,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Settings,
  VolumeX,
} from 'lucide-react';
import { useVoipStore } from '../hooks/useVoipStore';
import { canSpeakInChannel, getClientTalkPower } from '../utils/permissions';

export const VoiceControlBar: React.FC = () => {
  const {
    db,
    connectionState,
    connectedServerId,
    currentClientId,
    currentChannelId,
    audioState,
    micLevel,
    pttPressed,
    settings,
    updateSettings,
    setPttPressed,
    toggleMicMute,
    toggleDeafen,
    leaveVoiceChannel,
    disconnectFromServer,
    setActiveModal,
  } = useVoipStore();

  const server = db.virtual_server.find((s) => s.server_id === connectedServerId);
  const channel = db.channel.find((c) => c.channel_id === currentChannelId);
  const me = db.client.find((c) => c.client_id === currentClientId);
  const myAudio = currentClientId
    ? audioState[currentClientId] ?? { micMuted: false, deafened: false, speaking: false, awayMessage: null }
    : { micMuted: false, deafened: false, speaking: false, awayMessage: null };

  const isConnected = Boolean(connectedServerId && currentClientId);
  const canSpeak = isConnected && channel ? canSpeakInChannel(db, currentClientId!, channel) : false;
  const myTalkPower = currentClientId ? getClientTalkPower(db, currentClientId) : 0;

  return (
    <footer className="h-14 shrink-0 px-3.5 border-t border-[var(--ts-border)] bg-[var(--ts-bg-sidebar)] flex items-center justify-between gap-4 select-none z-20">
      {/* Left: Connection Status & Active Channel */}
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              connectionState === 'Transmitting_Voice'
                ? 'bg-[#38C77B] shadow-[0_0_8px_#38C77B]'
                : isConnected
                ? 'bg-[#38C77B]'
                : connectionState === 'Authenticating'
                ? 'bg-[#F5B942]'
                : 'bg-[#9DA4B0]/50'
            }`}
          />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[var(--ts-text-primary)] truncate">
              {isConnected && server
                ? `${server.server_name} · ${channel?.channel_name ?? 'Lobby'}`
                : 'Not Connected to Voice Server'}
            </div>
            <div className="text-[11px] text-[var(--ts-text-secondary)] flex items-center gap-2 truncate">
              <span className="font-mono-data">{connectionState}</span>
              {isConnected && me && (
                <>
                  <span>·</span>
                  <span className="truncate">
                    {me.nickname} (TP {myTalkPower})
                  </span>
                </>
              )}
              {isConnected && channel && !canSpeak && (
                <>
                  <span>·</span>
                  <span className="text-[#F5B942] font-medium">
                    Moderated (Needs TP {channel.needed_talk_power})
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Center: Audio Transmission & Mic / Deafen / PTT Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Mic Mute Toggle */}
        <button
          type="button"
          disabled={!isConnected}
          onClick={toggleMicMute}
          aria-pressed={myAudio.micMuted}
          title={myAudio.micMuted ? 'Unmute Microphone (Ctrl+M)' : 'Mute Microphone (Ctrl+M)'}
          className={`h-8 px-3 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            myAudio.micMuted
              ? 'bg-[#E45B65]/15 border-[#E45B65]/40 text-[#E45B65]'
              : 'bg-[var(--ts-bg-panel)] border-[var(--ts-border)] text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/60'
          }`}
        >
          {myAudio.micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-[#38C77B]" />}
          <span className="hidden sm:inline">{myAudio.micMuted ? 'Muted' : 'Mic On'}</span>
        </button>

        {/* Deafen / Headphones Toggle */}
        <button
          type="button"
          disabled={!isConnected}
          onClick={toggleDeafen}
          aria-pressed={myAudio.deafened}
          title={myAudio.deafened ? 'Undeafen Audio (Ctrl+D)' : 'Deafen Headphones (Ctrl+D)'}
          className={`h-8 px-3 rounded-lg border text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            myAudio.deafened
              ? 'bg-[#E45B65]/15 border-[#E45B65]/40 text-[#E45B65]'
              : 'bg-[var(--ts-bg-panel)] border-[var(--ts-border)] text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/60'
          }`}
        >
          {myAudio.deafened ? (
            <VolumeX className="w-3.5 h-3.5" />
          ) : (
            <Headphones className="w-3.5 h-3.5 text-[#4C8DFF]" />
          )}
          <span className="hidden sm:inline">{myAudio.deafened ? 'Deafened' : 'Audio On'}</span>
        </button>

        {/* Quick PTT / VAD Mode Segmented Toggle */}
        <div className="hidden lg:flex items-center h-8 p-0.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[10px] font-semibold ml-1">
          <button
            type="button"
            onClick={() =>
              updateSettings((prev) => ({
                ...prev,
                audio: { ...prev.audio, activationMode: 'PTT' },
              }))
            }
            className={`h-full px-2 rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              settings.audio.activationMode === 'PTT'
                ? 'bg-[var(--ts-bg-panel)] text-[#68B9FF]'
                : 'text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)]'
            }`}
            title="Switch to Push-to-Talk"
          >
            PTT
          </button>
          <button
            type="button"
            onClick={() =>
              updateSettings((prev) => ({
                ...prev,
                audio: { ...prev.audio, activationMode: 'VAD' },
              }))
            }
            className={`h-full px-2 rounded-md whitespace-nowrap transition-colors cursor-pointer ${
              settings.audio.activationMode === 'VAD'
                ? 'bg-[var(--ts-bg-panel)] text-[#38C77B]'
                : 'text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)]'
            }`}
            title="Switch to Voice Activation Detection"
          >
            VAD
          </button>
        </div>

        {/* Push-to-Talk Hold Button */}
        <button
          type="button"
          disabled={!isConnected || !currentChannelId || settings.audio.activationMode !== 'PTT'}
          onMouseDown={() => setPttPressed(true)}
          onMouseUp={() => setPttPressed(false)}
          onMouseLeave={() => setPttPressed(false)}
          onTouchStart={() => setPttPressed(true)}
          onTouchEnd={() => setPttPressed(false)}
          title={
            settings.audio.activationMode === 'PTT'
              ? `Hold to Talk (${settings.audio.pttKey}) — Simulated Opus Voice Engine`
              : 'Voice Activation Detection (VAD) active'
          }
          className={`h-8 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            pttPressed && canSpeak && !myAudio.micMuted
              ? 'bg-[#38C77B] border-[#38C77B] text-[#0D1A12] shadow-[0_0_12px_rgba(56,199,123,0.4)]'
              : settings.audio.activationMode === 'VAD' && isConnected && !myAudio.micMuted
              ? 'bg-[#4C8DFF]/15 border-[#4C8DFF]/40 text-[#68B9FF]'
              : 'bg-[var(--ts-bg-panel)] border-[var(--ts-border)] text-[var(--ts-text-primary)] hover:border-[#4C8DFF]'
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          <span>
            {settings.audio.activationMode === 'PTT'
              ? `Talk [${settings.audio.pttKey}]`
              : 'VAD Active'}
          </span>
        </button>

        {/* Compact Audio Level Meter */}
        <div
          className="hidden md:flex h-8 items-center gap-1.5 px-2.5 rounded-lg bg-[var(--ts-bg-main)] border border-[var(--ts-border)]"
          title="Simulated Audio Capture Pipeline (SpeexDSP -> Opus)"
        >
          <div className="w-12 h-2 rounded-sm bg-[var(--ts-bg-panel)] overflow-hidden">
            <div
              className={`h-full transition-all duration-100 ${
                micLevel > 75 ? 'bg-[#F5B942]' : 'bg-[#38C77B]'
              }`}
              style={{ width: `${micLevel}%` }}
            />
          </div>
          <span className="text-[10px] font-mono-data text-[var(--ts-text-secondary)] w-7 text-right">
            {micLevel}%
          </span>
        </div>
      </div>

      {/* Right: Leave Channel / Disconnect / Audio Settings */}
      <div className="flex items-center gap-1.5 shrink-0 flex-1 justify-end">
        <button
          type="button"
          onClick={() => setActiveModal({ type: 'settings', tab: 'audio' })}
          className="w-8 h-8 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/60 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          title="Audio & PTT Settings"
          aria-label="Audio & PTT Settings"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>

        {isConnected && currentChannelId && (
          <button
            type="button"
            onClick={leaveVoiceChannel}
            className="h-8 px-2.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-xs font-medium text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/60 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            title="Leave current voice channel"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Leave Channel</span>
          </button>
        )}

        {isConnected ? (
          <button
            type="button"
            onClick={() => disconnectFromServer('DISCONNECT')}
            className="h-8 px-3 rounded-lg bg-[#E45B65]/15 border border-[#E45B65]/40 text-[#E45B65] hover:bg-[#E45B65]/25 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            title="Disconnect from server"
          >
            <PhoneOff className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Disconnect</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActiveModal({ type: 'connect' })}
            className="h-8 px-3.5 rounded-lg bg-[#4C8DFF] hover:bg-[#3A7DF0] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            Connect...
          </button>
        )}
      </div>
    </footer>
  );
};
