import React from 'react';
import { Database, HelpCircle, Keyboard } from 'lucide-react';
import { useVoipStore } from '../../hooks/useVoipStore';
import { ModalBackdrop } from './ModalBackdrop';

export const ConfirmModal: React.FC<{
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}> = ({ title, message, confirmLabel, danger = false, onConfirm, onClose }) => {
  return (
    <ModalBackdrop title={title} maxWidth="max-w-md" onClose={onClose}>
      <div className="p-5 space-y-4">
        <p className="text-xs text-[var(--ts-text-primary)] leading-relaxed">{message}</p>
        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--ts-border)]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[var(--ts-border)] text-xs font-medium text-[var(--ts-text-secondary)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer ${
              danger ? 'bg-[#E45B65] hover:bg-[#D14953]' : 'bg-[#4C8DFF] hover:bg-[#3A7DF0]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
};

export const HelpModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { db, settings } = useVoipStore();

  const tables: { name: string; count: number }[] = [
    { name: 'virtual_server', count: db.virtual_server.length },
    { name: 'channel', count: db.channel.length },
    { name: 'server_group', count: db.server_group.length },
    { name: 'ban_rule', count: db.ban_rule.length },
    { name: 'client', count: db.client.length },
    { name: 'group_permission', count: db.group_permission.length },
    { name: 'client_server_group', count: db.client_server_group.length },
    { name: 'client_permission', count: db.client_permission.length },
    { name: 'channel_file', count: db.channel_file.length },
    { name: 'client_session', count: db.client_session.length },
    { name: 'chat_message', count: db.chat_message.length },
  ];

  return (
    <ModalBackdrop
      title="TeamSpeak VoIP System — Architecture & Shortcuts"
      subtitle="Specification Reference: DPSI-TS-01 rev D & db_teamspeak_voip"
      maxWidth="max-w-2xl"
      onClose={onClose}
    >
      <div className="p-5 space-y-5 text-xs">
        <div className="space-y-2">
          <div className="font-semibold text-[var(--ts-text-primary)] flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[#4C8DFF]" />
            <span>Keyboard Shortcuts & Voice Controls</span>
          </div>
          <div className="rounded-xl border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] divide-y divide-[var(--ts-border)]">
            <div className="px-3.5 py-2 flex justify-between">
              <span className="text-[var(--ts-text-secondary)]">Push-to-Talk (hold)</span>
              <span className="font-mono-data text-[var(--ts-text-primary)]">{settings.audio.pttKey}</span>
            </div>
            <div className="px-3.5 py-2 flex justify-between">
              <span className="text-[var(--ts-text-secondary)]">Toggle Microphone Mute</span>
              <span className="font-mono-data text-[var(--ts-text-primary)]">Ctrl + M</span>
            </div>
            <div className="px-3.5 py-2 flex justify-between">
              <span className="text-[var(--ts-text-secondary)]">Toggle Deafen Audio</span>
              <span className="font-mono-data text-[var(--ts-text-primary)]">Ctrl + D</span>
            </div>
            <div className="px-3.5 py-2 flex justify-between">
              <span className="text-[var(--ts-text-secondary)]">Double-click channel</span>
              <span className="text-[var(--ts-text-primary)]">Join / Switch Voice Channel</span>
            </div>
            <div className="px-3.5 py-2 flex justify-between">
              <span className="text-[var(--ts-text-secondary)]">Right-click server / channel / user</span>
              <span className="text-[var(--ts-text-primary)]">Open Context Menu</span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="font-semibold text-[var(--ts-text-primary)] flex items-center gap-2">
            <Database className="w-4 h-4 text-[#38C77B]" />
            <span>Relational Data Store (db_teamspeak_voip — 11 Tables)</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {tables.map((t) => (
              <div
                key={t.name}
                className="px-3 py-2 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] flex items-center justify-between"
              >
                <span className="font-mono-data text-[11px] text-[var(--ts-text-primary)] truncate">
                  {t.name}
                </span>
                <span className="font-mono-data text-[11px] text-[#4C8DFF] font-semibold">
                  {t.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-3 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-sidebar)] flex items-start gap-2.5 text-[11px] text-[var(--ts-text-secondary)] leading-relaxed">
          <HelpCircle className="w-4 h-4 text-[#4C8DFF] shrink-0 mt-0.5" />
          <span>
            Audio transmission uses a frontend simulation of the DPSI AudioStreamEngine pipeline (Capture → SpeexDSP Noise Suppression → Opus Codec → Talk Power Gate). All server authentication, ban checks, channel operations, permissions, file sharing, and session history are live and persisted locally.
          </span>
        </div>
      </div>
    </ModalBackdrop>
  );
};
