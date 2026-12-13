import React, { useState } from 'react';
import { Bell, Mic, Palette, RotateCcw, User } from 'lucide-react';
import { useVoipStore } from '../../hooks/useVoipStore';
import { ModalBackdrop } from './ModalBackdrop';

type SettingsTab = 'appearance' | 'audio' | 'notifications' | 'account';

export const SettingsModal: React.FC<{
  initialTab?: SettingsTab;
  onClose: () => void;
}> = ({ initialTab = 'audio', onClose }) => {
  const { settings, updateSettings, resetDatabaseToSeed, addToast } = useVoipStore();
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [capturingPtt, setCapturingPtt] = useState(false);

  const tabs: { key: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'audio', label: 'Audio', icon: Mic },
    { key: 'appearance', label: 'Appearance', icon: Palette },
    { key: 'notifications', label: 'Notifications', icon: Bell },
    { key: 'account', label: 'Account', icon: User },
  ];

  return (
    <ModalBackdrop
      title="Application Settings"
      subtitle="Client Preferences, Audio Pipeline (SpeexDSP / Opus) & RSA Identity"
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      <div className="flex flex-col sm:flex-row min-h-[380px]">
        {/* Left Nav */}
        <div className="w-full sm:w-44 shrink-0 border-b sm:border-b-0 sm:border-r border-[var(--ts-border)] bg-[var(--ts-bg-sidebar)] p-2.5 flex sm:flex-col gap-1">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors ${
                  tab === t.key
                    ? 'bg-[var(--ts-selected)] text-[#4C8DFF]'
                    : 'text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:bg-[var(--ts-hover)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 p-5 space-y-4 text-xs">
          {tab === 'appearance' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block font-medium text-[var(--ts-text-primary)]">Theme Mode</label>
                <div className="flex gap-2">
                  {(['dark', 'light'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        updateSettings((s) => ({
                          ...s,
                          appearance: { ...s.appearance, theme: mode },
                        }))
                      }
                      className={`px-4 py-2 rounded-lg border capitalize cursor-pointer ${
                        settings.appearance.theme === mode
                          ? 'bg-[#4C8DFF]/15 border-[#4C8DFF] text-[#4C8DFF] font-semibold'
                          : 'border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-[var(--ts-text-primary)]'
                      }`}
                    >
                      {mode} Mode
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-medium text-[var(--ts-text-primary)]">Accent Color</label>
                <div className="flex items-center gap-2">
                  {['#4C8DFF', '#38C77B', '#68B9FF', '#F5B942', '#9B7BFF'].map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() =>
                        updateSettings((s) => ({
                          ...s,
                          appearance: { ...s.appearance, accentColor: color },
                        }))
                      }
                      className={`w-7 h-7 rounded-lg cursor-pointer ${
                        settings.appearance.accentColor === color
                          ? 'ring-2 ring-white ring-offset-2 ring-offset-[#202329]'
                          : ''
                      }`}
                      style={{ backgroundColor: color }}
                      aria-label={`Select accent ${color}`}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <label className="font-medium text-[var(--ts-text-primary)]">Interface Scale</label>
                  <span className="font-mono-data text-[var(--ts-text-secondary)]">
                    {Math.round(settings.appearance.uiScale * 100)}%
                  </span>
                </div>
                <select
                  value={settings.appearance.uiScale}
                  onChange={(e) =>
                    updateSettings((s) => ({
                      ...s,
                      appearance: { ...s.appearance, uiScale: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
                >
                  <option value={0.9}>Compact (90%)</option>
                  <option value={1}>Standard (100%)</option>
                  <option value={1.06}>Comfortable (106%)</option>
                </select>
              </div>
            </div>
          )}

          {tab === 'audio' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3">
                <div className="space-y-1">
                  <label className="block font-medium text-[var(--ts-text-primary)]">Input Device</label>
                  <select
                    value={settings.audio.inputDevice}
                    onChange={(e) =>
                      updateSettings((s) => ({
                        ...s,
                        audio: { ...s.audio, inputDevice: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
                  >
                    <option>Default — Studio Condenser Mic (USB)</option>
                    <option>Headset Boom Microphone (Realtek HD)</option>
                    <option>Virtual Audio Cable (Simulated)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block font-medium text-[var(--ts-text-primary)]">Output Device</label>
                  <select
                    value={settings.audio.outputDevice}
                    onChange={(e) =>
                      updateSettings((s) => ({
                        ...s,
                        audio: { ...s.audio, outputDevice: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
                  >
                    <option>Default — Open-Back Headphones</option>
                    <option>Desktop Speakers (HDMI Audio)</option>
                    <option>USB DAC Line Out</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <label className="font-medium text-[var(--ts-text-primary)]">Mic Gain</label>
                    <span className="font-mono-data">{settings.audio.micVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.audio.micVolume}
                    onChange={(e) =>
                      updateSettings((s) => ({
                        ...s,
                        audio: { ...s.audio, micVolume: Number(e.target.value) },
                      }))
                    }
                    className="w-full accent-[#4C8DFF]"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <label className="font-medium text-[var(--ts-text-primary)]">Speaker Output</label>
                    <span className="font-mono-data">{settings.audio.speakerVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.audio.speakerVolume}
                    onChange={(e) =>
                      updateSettings((s) => ({
                        ...s,
                        audio: { ...s.audio, speakerVolume: Number(e.target.value) },
                      }))
                    }
                    className="w-full accent-[#4C8DFF]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block font-medium text-[var(--ts-text-primary)]">
                  Capture Activation Mode
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings((s) => ({
                        ...s,
                        audio: { ...s.audio, activationMode: 'PTT' },
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg border cursor-pointer ${
                      settings.audio.activationMode === 'PTT'
                        ? 'bg-[#4C8DFF]/15 border-[#4C8DFF] text-[#4C8DFF] font-semibold'
                        : 'border-[var(--ts-border)] bg-[var(--ts-bg-panel)]'
                    }`}
                  >
                    Push-To-Talk (PTT)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings((s) => ({
                        ...s,
                        audio: { ...s.audio, activationMode: 'VAD' },
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg border cursor-pointer ${
                      settings.audio.activationMode === 'VAD'
                        ? 'bg-[#4C8DFF]/15 border-[#4C8DFF] text-[#4C8DFF] font-semibold'
                        : 'border-[var(--ts-border)] bg-[var(--ts-bg-panel)]'
                    }`}
                  >
                    Voice Activation (VAD)
                  </button>

                  {settings.audio.activationMode === 'PTT' && (
                    <button
                      type="button"
                      onKeyDown={(e) => {
                        if (!capturingPtt) return;
                        e.preventDefault();
                        const keyName = e.code === 'Space' ? 'Space' : e.code;
                        updateSettings((s) => ({
                          ...s,
                          audio: { ...s.audio, pttKey: keyName },
                        }));
                        setCapturingPtt(false);
                      }}
                      onClick={() => setCapturingPtt(true)}
                      className="px-3 py-1.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] font-mono-data cursor-pointer"
                    >
                      {capturingPtt ? 'Press any key...' : `Hotkey: ${settings.audio.pttKey}`}
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-[var(--ts-text-primary)]">SpeexDSP Noise Reduction</span>
                  <input
                    type="checkbox"
                    checked={settings.audio.noiseReduction}
                    onChange={(e) =>
                      updateSettings((s) => ({
                        ...s,
                        audio: { ...s.audio, noiseReduction: e.target.checked },
                      }))
                    }
                    className="w-4 h-4 accent-[#4C8DFF]"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-[var(--ts-text-primary)]">Acoustic Echo Cancellation</span>
                  <input
                    type="checkbox"
                    checked={settings.audio.echoCancellation}
                    onChange={(e) =>
                      updateSettings((s) => ({
                        ...s,
                        audio: { ...s.audio, echoCancellation: e.target.checked },
                      }))
                    }
                    className="w-4 h-4 accent-[#4C8DFF]"
                  />
                </label>
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-3">
              <label className="flex items-center justify-between py-1 cursor-pointer">
                <div>
                  <div className="font-medium text-[var(--ts-text-primary)]">Message Notifications</div>
                  <div className="text-[11px] text-[var(--ts-text-secondary)]">
                    Show toast alerts on incoming channel messages
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifications.messageNotifications}
                  onChange={(e) =>
                    updateSettings((s) => ({
                      ...s,
                      notifications: { ...s.notifications, messageNotifications: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 accent-[#4C8DFF]"
                />
              </label>

              <label className="flex items-center justify-between py-1 cursor-pointer">
                <div>
                  <div className="font-medium text-[var(--ts-text-primary)]">Connection Events</div>
                  <div className="text-[11px] text-[var(--ts-text-secondary)]">
                    Notify when connecting, switching servers, or disconnecting
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifications.connectionNotifications}
                  onChange={(e) =>
                    updateSettings((s) => ({
                      ...s,
                      notifications: { ...s.notifications, connectionNotifications: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 accent-[#4C8DFF]"
                />
              </label>

              <label className="flex items-center justify-between py-1 cursor-pointer">
                <div>
                  <div className="font-medium text-[var(--ts-text-primary)]">Audio Cues (WebAudio)</div>
                  <div className="text-[11px] text-[var(--ts-text-secondary)]">
                    Play subtle synthesized tones on mic mute, deafen, and channel join
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifications.soundNotifications}
                  onChange={(e) =>
                    updateSettings((s) => ({
                      ...s,
                      notifications: { ...s.notifications, soundNotifications: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 accent-[#4C8DFF]"
                />
              </label>
            </div>
          )}

          {tab === 'account' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="block font-medium text-[var(--ts-text-primary)]">Default Nickname</label>
                <input
                  type="text"
                  value={settings.account.nickname}
                  onChange={(e) =>
                    updateSettings((s) => ({
                      ...s,
                      account: { ...s.account, nickname: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-medium text-[var(--ts-text-primary)]">
                  RSA/ECC Unique Identity
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={settings.account.uniqueId}
                    onChange={(e) =>
                      updateSettings((s) => ({
                        ...s,
                        account: { ...s.account, uniqueId: e.target.value },
                      }))
                    }
                    className="flex-1 px-3 py-2 font-mono-data rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const newId = `uid_rsa_${Math.random().toString(36).slice(2, 10)}`;
                      updateSettings((s) => ({
                        ...s,
                        account: { ...s.account, uniqueId: newId },
                      }));
                      addToast('Identity Generated', `New Unique ID: ${newId}`, 'info');
                    }}
                    className="px-3 py-2 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] hover:border-[#4C8DFF] cursor-pointer"
                  >
                    Regenerate
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--ts-border)] flex items-center justify-between">
                <div className="text-[11px] text-[var(--ts-text-secondary)]">
                  Restore seed db_teamspeak_voip (79 sessions, 12 clients, 8 channels)
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetDatabaseToSeed();
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#E45B65]/40 text-[#E45B65] hover:bg-[#E45B65]/12 flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Seed DB</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalBackdrop>
  );
};
