import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useVoipStore } from '../../hooks/useVoipStore';
import { CodecType } from '../../types/teamspeak';
import { ModalBackdrop } from './ModalBackdrop';

export const ChannelModal: React.FC<{
  mode: 'create' | 'edit';
  serverId: number;
  channelId?: number;
  parentChannelId?: number | null;
  onClose: () => void;
}> = ({ mode, serverId, channelId, parentChannelId = null, onClose }) => {
  const { db, channelPasswords, createChannel, updateChannel } = useVoipStore();

  const existing =
    mode === 'edit' && channelId
      ? db.channel.find((c) => c.channel_id === channelId)
      : undefined;

  const topLevelParents = db.channel.filter(
    (c) => c.server_id === serverId && c.parent_channel_id === null && c.channel_id !== channelId
  );

  const [name, setName] = useState(existing?.channel_name ?? '');
  const [topic, setTopic] = useState(existing?.channel_topic ?? '');
  const [parentId, setParentId] = useState<string>(
    existing?.parent_channel_id !== undefined && existing.parent_channel_id !== null
      ? String(existing.parent_channel_id)
      : parentChannelId
      ? String(parentChannelId)
      : ''
  );
  const [codec, setCodec] = useState<CodecType>(existing?.codec ?? 4);
  const [quality, setQuality] = useState<number>(existing?.codec_quality ?? 7);
  const [maxClients, setMaxClients] = useState<number>(existing?.max_clients ?? 20);
  const [neededTalkPower, setNeededTalkPower] = useState<number>(
    existing?.needed_talk_power ?? 0
  );
  const [channelPassword, setChannelPassword] = useState<string>(
    channelId ? channelPasswords[channelId] ?? '' : ''
  );
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedParent = parentId ? Number(parentId) : null;

    if (mode === 'create') {
      const res = createChannel({
        server_id: serverId,
        parent_channel_id: parsedParent,
        channel_name: name,
        channel_topic: topic,
        codec,
        codec_quality: quality,
        max_clients: maxClients,
        needed_talk_power: neededTalkPower,
        channel_password: channelPassword,
      });
      if (!res.ok) {
        setError(res.error ?? 'Failed to create channel.');
        return;
      }
      onClose();
    } else if (existing) {
      const res = updateChannel(existing.channel_id, {
        channel_name: name,
        channel_topic: topic.trim() || null,
        parent_channel_id: parsedParent,
        codec,
        codec_quality: quality,
        max_clients: maxClients,
        needed_talk_power: neededTalkPower,
        channel_password: channelPassword,
      });
      if (!res.ok) {
        setError(res.error ?? 'Failed to update channel.');
        return;
      }
      onClose();
    }
  };

  return (
    <ModalBackdrop
      title={mode === 'create' ? 'Create Channel' : `Edit Channel: ${existing?.channel_name}`}
      subtitle="UI-TS-03 · channel table & Opus Codec Preset"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
            Channel Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Ruang Diskusi"
            className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
            required
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
            Channel Topic
          </label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Diskusi tugas RSI"
            className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
            Parent Channel
          </label>
          <select
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
          >
            <option value="">(Top-level channel — no parent)</option>
            {topLevelParents.map((p) => (
              <option key={p.channel_id} value={p.channel_id}>
                {p.channel_name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
              Audio Codec
            </label>
            <select
              value={codec}
              onChange={(e) => setCodec(Number(e.target.value) as CodecType)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
            >
              <option value={4}>Opus Voice (codec 4)</option>
              <option value={5}>Opus Music (codec 5)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
              Max Clients
            </label>
            <input
              type="number"
              min={1}
              max={200}
              value={maxClients}
              onChange={(e) => setMaxClients(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs font-mono-data rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label className="font-medium text-[var(--ts-text-primary)]">
              Codec Quality (1–10)
            </label>
            <span className="font-mono-data text-[#4C8DFF] font-semibold">
              {quality} / 10 (~{quality * 6 + 12} kbps)
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
            className="w-full accent-[#4C8DFF]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
              Needed Talk Power
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={neededTalkPower}
              onChange={(e) => setNeededTalkPower(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs font-mono-data rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
              Channel Password (optional)
            </label>
            <input
              type="text"
              value={channelPassword}
              onChange={(e) => setChannelPassword(e.target.value)}
              placeholder="Open channel"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
            />
          </div>
        </div>

        {error && (
          <div className="p-2.5 rounded-lg border border-[#E45B65]/40 bg-[#E45B65]/10 text-xs text-[#E45B65] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="pt-2 border-t border-[var(--ts-border)] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[var(--ts-border)] text-xs font-medium text-[var(--ts-text-secondary)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#4C8DFF] hover:bg-[#3A7DF0] text-white text-xs font-semibold cursor-pointer"
          >
            {mode === 'create' ? 'Save Channel' : 'Update Channel'}
          </button>
        </div>
      </form>
    </ModalBackdrop>
  );
};
