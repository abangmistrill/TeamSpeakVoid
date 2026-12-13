import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FolderOpen,
  Paperclip,
  Search,
  Send,
  Smile,
  X,
} from 'lucide-react';
import { useVoipStore } from '../hooks/useVoipStore';
import { AvatarBadge } from './AvatarBadge';

const QUICK_EMOJIS = ['👍', '✅', '🎤', '🎧', '📌', '🔥', '🚀', '⚠️', '📄', '😄'];

export const TextChannelView: React.FC<{ channelId: number }> = ({ channelId }) => {
  const {
    db,
    connectedServerId,
    currentClientId,
    systemLogs,
    sendChatMessage,
    setActiveModal,
  } = useVoipStore();

  const [draft, setDraft] = useState('');
  const [msgSearch, setMsgSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const channel = db.channel.find((c) => c.channel_id === channelId);
  const isConnected = Boolean(
    connectedServerId && channel && connectedServerId === channel.server_id && currentClientId
  );

  const messages = useMemo(() => {
    const q = msgSearch.trim().toLowerCase();
    return db.chat_message
      .filter((m) => m.channel_id === channelId)
      .filter((m) => {
        if (!q) return true;
        const sender = db.client.find((c) => c.client_id === m.client_id)?.nickname ?? '';
        return m.message_text.toLowerCase().includes(q) || sender.toLowerCase().includes(q);
      })
      .sort((a, b) => a.sent_at.localeCompare(b.sent_at));
  }, [db.chat_message, db.client, channelId, msgSearch]);

  const channelEvents = useMemo(
    () => systemLogs.filter((l) => l.channel_id === channelId).slice(-6),
    [systemLogs, channelId]
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, channelId]);

  const handleSend = () => {
    if (!draft.trim() || !isConnected) return;
    sendChatMessage(channelId, draft);
    setDraft('');
    setShowEmojis(false);
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[var(--ts-bg-main)]">
      {/* Compact Chat Toolbar */}
      <div className="px-4 py-2 border-b border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] flex items-center justify-between gap-2">
        <div className="text-xs font-semibold text-[var(--ts-text-primary)] flex items-center gap-2">
          <span>Channel Log & Chat</span>
          <span className="text-[11px] font-normal font-mono-data text-[var(--ts-text-secondary)]">
            ({messages.length} messages)
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {showSearch ? (
            <div className="h-7 flex items-center gap-1 bg-[var(--ts-bg-main)] border border-[#4C8DFF]/50 rounded-md px-2">
              <Search className="w-3 h-3 text-[var(--ts-text-secondary)]" />
              <input
                type="text"
                value={msgSearch}
                onChange={(e) => setMsgSearch(e.target.value)}
                placeholder="Filter messages..."
                className="w-36 text-xs bg-transparent text-[var(--ts-text-primary)] focus:outline-none"
                autoFocus
              />
              <button
                type="button"
                onClick={() => {
                  setMsgSearch('');
                  setShowSearch(false);
                }}
                className="text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] cursor-pointer"
                aria-label="Close message search"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowSearch(true)}
              className="h-7 px-2.5 rounded-md border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-xs text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/50 flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
              title="Search channel chat messages"
            >
              <Search className="w-3 h-3" />
              <span>Search</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveModal({ type: 'files', channelId })}
            className="h-7 px-2.5 rounded-md border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-xs text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/50 flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            title="Browse & Upload Channel Files"
          >
            <FolderOpen className="w-3 h-3 text-[#4C8DFF]" />
            <span>Files</span>
          </button>
        </div>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5">
        {messages.map((msg, idx) => {
          const sender = db.client.find((c) => c.client_id === msg.client_id);
          const prev = idx > 0 ? messages[idx - 1] : null;
          const isGrouped =
            prev &&
            prev.client_id === msg.client_id &&
            prev.sent_at.slice(0, 16) === msg.sent_at.slice(0, 16);
          const isMe = msg.client_id === currentClientId;

          return (
            <div
              key={msg.message_id}
              className={`flex items-start gap-2.5 group ${isGrouped ? 'pl-8 -mt-1.5' : ''}`}
            >
              {!isGrouped && (
                <AvatarBadge
                  nickname={sender?.nickname ?? 'User'}
                  size="sm"
                  online={sender?.status === 'ACTIVE'}
                  colorSeed={msg.client_id}
                />
              )}

              <div className="min-w-0 flex-1">
                {!isGrouped && (
                  <div className="flex items-baseline gap-2 mb-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        sender && setActiveModal({ type: 'userProfile', clientId: sender.client_id })
                      }
                      className={`text-xs font-semibold hover:underline cursor-pointer ${
                        isMe ? 'text-[#68B9FF]' : 'text-[var(--ts-text-primary)]'
                      }`}
                    >
                      {sender?.nickname ?? `Client #${msg.client_id}`}
                    </button>
                    <span className="text-[10px] font-mono-data text-[var(--ts-text-secondary)]">
                      {msg.sent_at}
                    </span>
                  </div>
                )}
                <p className="text-xs text-[var(--ts-text-primary)] leading-relaxed whitespace-pre-wrap break-words">
                  {msg.message_text}
                </p>
              </div>
            </div>
          );
        })}

        {messages.length === 0 && (
          <div className="py-8 text-center text-xs text-[var(--ts-text-secondary)]">
            No messages in #{channel?.channel_name ?? 'channel'} matching filter.
          </div>
        )}

        {/* Recent Channel System Events */}
        {channelEvents.length > 0 && (
          <div className="pt-2 border-t border-[var(--ts-border)] space-y-1">
            {channelEvents.map((ev) => (
              <div
                key={ev.id}
                className="text-[11px] font-mono-data text-[var(--ts-text-secondary)] flex items-center gap-2"
              >
                <span className="text-[#4C8DFF]">[{ev.timestamp}]</span>
                <span>{ev.text}</span>
              </div>
            ))}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <div className="p-3 border-t border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] relative">
        {showEmojis && (
          <div className="absolute bottom-full left-3 mb-1.5 p-2 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] shadow-xl flex items-center gap-1 z-20">
            {QUICK_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setDraft((d) => `${d}${em}`)}
                className="w-7 h-7 rounded hover:bg-[var(--ts-hover)] text-sm flex items-center justify-center cursor-pointer"
              >
                {em}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!isConnected}
            onClick={() => setActiveModal({ type: 'files', channelId })}
            className="w-9 h-9 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/60 flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="Attach / Browse Channel Files"
            aria-label="Attach or Browse Files"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={!isConnected}
            onClick={() => setShowEmojis((s) => !s)}
            className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer ${
              showEmojis
                ? 'border-[#4C8DFF] bg-[#4C8DFF]/15 text-[#68B9FF]'
                : 'border-[var(--ts-border)] bg-[var(--ts-bg-panel)] text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/60'
            }`}
            title="Insert Emoji"
            aria-label="Insert Emoji"
          >
            <Smile className="w-4 h-4" />
          </button>

          <textarea
            rows={1}
            disabled={!isConnected}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={
              isConnected
                ? `Message #${channel?.channel_name ?? 'channel'} (Enter to send, Shift+Enter newline)...`
                : 'Connect to this server to send channel chat messages...'
            }
            className="flex-1 h-9 min-h-[36px] resize-none px-3 py-2 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)] placeholder:text-[var(--ts-text-secondary)] focus:outline-none focus:border-[#4C8DFF] disabled:opacity-50"
          />

          <button
            type="button"
            disabled={!isConnected || !draft.trim()}
            onClick={handleSend}
            className="h-9 px-4 rounded-lg bg-[#4C8DFF] hover:bg-[#3A7DF0] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </div>
      </div>
    </div>
  );
};
