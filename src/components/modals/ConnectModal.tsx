import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, PlugZap, Star } from 'lucide-react';
import { useVoipStore } from '../../hooks/useVoipStore';
import { ModalBackdrop } from './ModalBackdrop';

export const ConnectModal: React.FC<{ prefillServerId?: number; onClose: () => void }> = ({
  prefillServerId,
  onClose,
}) => {
  const { db, serverMeta, settings, connectToServer, createServer } = useVoipStore();

  const initialServer =
    (prefillServerId
      ? db.virtual_server.find((s) => s.server_id === prefillServerId)
      : db.virtual_server[0]) ?? db.virtual_server[0];

  const [address, setAddress] = useState(
    initialServer ? serverMeta[initialServer.server_id]?.address ?? 'localhost' : 'localhost'
  );
  const [port, setPort] = useState(String(initialServer?.server_port ?? 9987));
  const [nickname, setNickname] = useState(settings.account.nickname);
  const [password, setPassword] = useState('');
  const [uniqueId, setUniqueId] = useState(settings.account.uniqueId);
  const [saveAsBookmark, setSaveAsBookmark] = useState(false);

  const [connecting, setConnecting] = useState(false);
  const [stepLabel, setStepLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSelectSaved = (serverId: number) => {
    const srv = db.virtual_server.find((s) => s.server_id === serverId);
    if (!srv) return;
    setAddress(serverMeta[srv.server_id]?.address ?? 'localhost');
    setPort(String(srv.server_port));
    setPassword('');
    setErrorMsg('');
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const parsedPort = Number(port);
    if (!address.trim()) {
      setErrorMsg('Invalid address: Server Address is required.');
      return;
    }
    if (!Number.isInteger(parsedPort) || parsedPort < 1024 || parsedPort > 65535) {
      setErrorMsg('Invalid port: Port must be between 1024 and 65535.');
      return;
    }
    if (!nickname.trim()) {
      setErrorMsg('Nickname is required.');
      return;
    }

    if (saveAsBookmark) {
      createServer({
        server_name: address.trim(),
        server_port: parsedPort,
        max_clients: 32,
        server_password: password.trim() || null,
        address: address.trim(),
        description: 'Saved via Connect dialog',
        is_favorite: false,
      });
    }

    setConnecting(true);
    const res = await connectToServer(
      {
        address: address.trim(),
        port: parsedPort,
        nickname: nickname.trim(),
        password,
        uniqueId: uniqueId.trim() || settings.account.uniqueId,
      },
      (step) => setStepLabel(step)
    );
    setConnecting(false);

    if (!res.ok) {
      setErrorMsg(res.error ?? 'Connection rejected.');
      return;
    }

    setStepLabel('Connected!');
    setTimeout(onClose, 250);
  };

  return (
    <ModalBackdrop
      title="Connect to Server"
      subtitle="UC-TS-01 · RSA Unique ID Handshake & Ban Verification"
      maxWidth="max-w-xl"
      onClose={onClose}
    >
      <form onSubmit={handleConnect} className="p-5 space-y-4">
        {/* Saved & Favorite Quick-Fill */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ts-text-secondary)]">
            Saved & Favorite Servers
          </div>
          <div className="flex flex-wrap gap-1.5">
            {db.virtual_server.map((srv) => {
              const meta = serverMeta[srv.server_id];
              const active =
                Number(port) === srv.server_port &&
                address.toLowerCase() === (meta?.address ?? 'localhost').toLowerCase();
              return (
                <button
                  key={srv.server_id}
                  type="button"
                  onClick={() => handleSelectSaved(srv.server_id)}
                  className={`px-2.5 py-1 rounded-md border text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#4C8DFF]/15 border-[#4C8DFF] text-[#68B9FF]'
                      : 'bg-[var(--ts-bg-panel)] border-[var(--ts-border)] text-[var(--ts-text-primary)] hover:border-[#4C8DFF]/50'
                  }`}
                >
                  {meta?.is_favorite && (
                    <Star className="w-3 h-3 text-[#F5B942] fill-[#F5B942]" />
                  )}
                  <span>{srv.server_name}</span>
                  <span className="font-mono-data text-[10px] text-[var(--ts-text-secondary)]">
                    :{srv.server_port}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Form Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 space-y-1">
            <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
              Server Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="localhost or ts.contoh.ac.id"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)] focus:outline-none focus:border-[#4C8DFF]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
              Server Port
            </label>
            <input
              type="number"
              value={port}
              onChange={(e) => setPort(e.target.value)}
              min={1024}
              max={65535}
              className="w-full px-3 py-2 text-xs font-mono-data rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)] focus:outline-none focus:border-[#4C8DFF]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
              Nickname
            </label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Andi"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)] focus:outline-none focus:border-[#4C8DFF]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
              Server Password (optional)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Leave blank if open"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)] focus:outline-none focus:border-[#4C8DFF]"
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-medium text-[var(--ts-text-primary)]">
              Identity / Unique ID (RSA Public Key)
            </label>
            <div className="flex items-center gap-2 text-[10px]">
              <button
                type="button"
                onClick={() => {
                  setUniqueId('uid_rsi_andi_001');
                  setNickname('Andi');
                }}
                className="text-[#4C8DFF] hover:underline cursor-pointer"
              >
                Andi (Admin)
              </button>
              <button
                type="button"
                onClick={() => {
                  setUniqueId('uid_rsi_gita_007');
                  setNickname('Gita');
                }}
                className="text-[#68B9FF] hover:underline cursor-pointer"
              >
                Gita (Guest)
              </button>
              <button
                type="button"
                onClick={() => {
                  setUniqueId('uid_rsi_joko_010');
                  setNickname('Joko');
                }}
                className="text-[#E45B65] hover:underline cursor-pointer"
              >
                Joko (Banned Test)
              </button>
            </div>
          </div>
          <input
            type="text"
            value={uniqueId}
            onChange={(e) => setUniqueId(e.target.value)}
            className="w-full px-3 py-2 text-xs font-mono-data rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)] focus:outline-none focus:border-[#4C8DFF]"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-[var(--ts-text-secondary)] cursor-pointer">
          <input
            type="checkbox"
            checked={saveAsBookmark}
            onChange={(e) => setSaveAsBookmark(e.target.checked)}
            className="rounded border-[var(--ts-border)]"
          />
          <span>Save new server entry to Server Rail if not already bookmarked</span>
        </label>

        {/* Handshake Status / Error */}
        {connecting && (
          <div className="p-3 rounded-lg border border-[#4C8DFF]/40 bg-[#4C8DFF]/10 flex items-center gap-2.5 text-xs text-[#68B9FF]">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <span>{stepLabel || 'Connecting...'}</span>
          </div>
        )}

        {!connecting && stepLabel === 'Connected!' && (
          <div className="p-3 rounded-lg border border-[#38C77B]/40 bg-[#38C77B]/10 flex items-center gap-2.5 text-xs text-[#38C77B]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Handshake verified! Connected to server.</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-lg border border-[#E45B65]/40 bg-[#E45B65]/10 flex items-start gap-2.5 text-xs text-[#E45B65]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Footer Buttons */}
        <div className="pt-2 border-t border-[var(--ts-border)] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[var(--ts-border)] text-xs font-medium text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={connecting}
            className="px-4 py-2 rounded-lg bg-[#4C8DFF] hover:bg-[#3A7DF0] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <PlugZap className="w-3.5 h-3.5" />
            <span>{connecting ? 'Connecting...' : 'Connect'}</span>
          </button>
        </div>
      </form>
    </ModalBackdrop>
  );
};
