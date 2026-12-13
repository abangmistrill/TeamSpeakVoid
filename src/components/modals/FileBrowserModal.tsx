import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useVoipStore } from '../../hooks/useVoipStore';
import { ChannelFile, MediaType } from '../../types/teamspeak';
import { formatBytes } from '../../utils/databaseEngine';
import { canDeleteFile, canUploadFile } from '../../utils/permissions';
import { ModalBackdrop } from './ModalBackdrop';

export const FileBrowserModal: React.FC<{ channelId: number; onClose: () => void }> = ({
  channelId,
  onClose,
}) => {
  const { db, currentClientId, uploadChannelFile, deleteChannelFile, addToast } = useVoipStore();

  const [activeChannelId, setActiveChannelId] = useState<number>(channelId);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<MediaType | 'ALL'>('ALL');
  const [uploadMediaType, setUploadMediaType] = useState<MediaType>('Attachment');
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [selectedFile, setSelectedFile] = useState<ChannelFile | null>(null);
  const [previewFile, setPreviewFile] = useState<ChannelFile | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const channel = db.channel.find((c) => c.channel_id === activeChannelId);
  const serverChannels = db.channel.filter((c) => c.server_id === (channel?.server_id ?? 1));

  const files = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.channel_file
      .filter((f) => f.channel_id === activeChannelId)
      .filter((f) => (typeFilter === 'ALL' ? true : f.media_type === typeFilter))
      .filter((f) => {
        if (!q) return true;
        const uploader = db.client.find((c) => c.client_id === f.client_id)?.nickname ?? '';
        return f.file_name.toLowerCase().includes(q) || uploader.toLowerCase().includes(q);
      })
      .sort((a, b) => b.uploaded_at.localeCompare(a.uploaded_at));
  }, [db.channel_file, db.client, activeChannelId, typeFilter, search]);

  const canUpload = currentClientId ? canUploadFile(db, currentClientId) : false;

  const startSimulatedUpload = (name: string, size: number) => {
    if (!currentClientId) {
      addToast('Not Connected', 'Connect to the server to upload files.', 'warning');
      return;
    }
    if (!canUpload) {
      addToast('Permission Denied', 'Missing permission b_ft_upload_files.', 'error');
      return;
    }
    setUploadProgress(15);
    const timer = setInterval(() => {
      setUploadProgress((p) => {
        if (p === null) return null;
        if (p >= 100) {
          clearInterval(timer);
          const res = uploadChannelFile(activeChannelId, name, size, uploadMediaType);
          if (!res.ok) {
            addToast('Upload Rejected', res.error ?? 'Quota exceeded.', 'error');
          }
          setTimeout(() => setUploadProgress(null), 350);
          return 100;
        }
        return p + 25;
      });
    }, 120);
  };

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const f = fileList[0];
    startSimulatedUpload(f.name, Math.max(1024, f.size));
  };

  const handleDownload = (f: ChannelFile) => {
    // Generate synthetic blob download so the action behaves like a real download
    const content = `TeamSpeak VoIP System — File Transfer Metadata\nFile: ${f.file_name}\nSize: ${formatBytes(
      f.file_size
    )}\nMedia Type: ${f.media_type}\nUploaded At: ${f.uploaded_at}\nChannel ID: ${f.channel_id}\n`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = f.file_name.endsWith('.txt') ? f.file_name : `${f.file_name}.meta.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    addToast('Download Started', `Downloading "${f.file_name}" (${formatBytes(f.file_size)}) via TCP 30033.`, 'success');
  };

  return (
    <ModalBackdrop
      title={`File Browser — ${channel?.channel_name ?? 'Channel'}`}
      subtitle="UI-TS-04 · channel_file repository (TCP Port 30033)"
      maxWidth="max-w-3xl"
      onClose={onClose}
    >
      <div className="p-5 space-y-4">
        {/* Channel & Filter Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <select
              value={activeChannelId}
              onChange={(e) => {
                setActiveChannelId(Number(e.target.value));
                setSelectedFile(null);
                setPreviewFile(null);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-xs text-[var(--ts-text-primary)]"
            >
              {serverChannels.map((c) => (
                <option key={c.channel_id} value={c.channel_id}>
                  #{c.channel_name}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as MediaType | 'ALL')}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-xs text-[var(--ts-text-primary)]"
            >
              <option value="ALL">All Types</option>
              <option value="Attachment">Attachment</option>
              <option value="Avatar">Avatar</option>
              <option value="Icon">Icon</option>
            </select>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--ts-text-secondary)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search filename or uploader..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)] w-52"
            />
          </div>
        </div>

        {/* Drag & Drop Area (area_drop) */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFilesSelected(e.dataTransfer.files);
          }}
          className={`p-4 rounded-xl border border-dashed transition-colors flex flex-col sm:flex-row items-center justify-between gap-3 ${
            dragActive
              ? 'border-[#4C8DFF] bg-[#4C8DFF]/10'
              : 'border-[var(--ts-border)] bg-[var(--ts-bg-panel)]'
          }`}
        >
          <div className="flex items-center gap-3">
            <Upload className="w-5 h-5 text-[#4C8DFF] shrink-0" />
            <div>
              <div className="text-xs font-medium text-[var(--ts-text-primary)]">
                Drag and drop a file here to upload
              </div>
              <div className="text-[11px] text-[var(--ts-text-secondary)]">
                Max file size: 25 MB · Permission: b_ft_upload_files ({canUpload ? 'Granted' : 'Denied/Offline'})
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={uploadMediaType}
              onChange={(e) => setUploadMediaType(e.target.value as MediaType)}
              className="px-2 py-1.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-main)] text-xs text-[var(--ts-text-primary)]"
            >
              <option value="Attachment">Attachment</option>
              <option value="Avatar">Avatar</option>
              <option value="Icon">Icon</option>
            </select>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={(e) => handleFilesSelected(e.target.files)}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-[#4C8DFF] hover:bg-[#3A7DF0] text-white text-xs font-semibold cursor-pointer"
            >
              Select File
            </button>
          </div>
        </div>

        {/* Transfer Progress Bar (prg_upload) */}
        {uploadProgress !== null && (
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] font-mono-data text-[var(--ts-text-secondary)]">
              <span>Transferring via TCP 30033...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="h-2 rounded bg-[var(--ts-bg-main)] overflow-hidden">
              <div
                className="h-full bg-[#38C77B] transition-all duration-100"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* File Table (list_files) */}
        <div className="rounded-xl border border-[var(--ts-border)] overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-[var(--ts-bg-sidebar)] text-[11px] text-[var(--ts-text-secondary)]">
              <tr>
                <th className="px-3 py-2 font-medium">Filename</th>
                <th className="px-3 py-2 font-medium">Type</th>
                <th className="px-3 py-2 font-medium text-right">Size</th>
                <th className="px-3 py-2 font-medium">Uploaded By</th>
                <th className="px-3 py-2 font-medium">Date</th>
                <th className="px-3 py-2 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ts-border)]">
              {files.map((f) => {
                const uploader = db.client.find((c) => c.client_id === f.client_id);
                const isSelected = selectedFile?.file_id === f.file_id;
                const allowDelete = currentClientId
                  ? canDeleteFile(db, currentClientId, f.client_id)
                  : false;

                return (
                  <tr
                    key={f.file_id}
                    onClick={() => setSelectedFile(f)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[var(--ts-selected)]' : 'hover:bg-[var(--ts-hover)]'
                    }`}
                  >
                    <td className="px-3 py-2 font-medium text-[var(--ts-text-primary)] flex items-center gap-2">
                      {f.media_type === 'Attachment' ? (
                        <FileText className="w-3.5 h-3.5 text-[#4C8DFF] shrink-0" />
                      ) : (
                        <ImageIcon className="w-3.5 h-3.5 text-[#38C77B] shrink-0" />
                      )}
                      <span className="truncate max-w-[180px]">{f.file_name}</span>
                    </td>
                    <td className="px-3 py-2 text-[var(--ts-text-secondary)]">{f.media_type}</td>
                    <td className="px-3 py-2 text-right font-mono-data text-[var(--ts-text-secondary)]">
                      {formatBytes(f.file_size)}
                    </td>
                    <td className="px-3 py-2 text-[var(--ts-text-primary)]">
                      {uploader?.nickname ?? `Client #${f.client_id}`}
                    </td>
                    <td className="px-3 py-2 font-mono-data text-[11px] text-[var(--ts-text-secondary)]">
                      {f.uploaded_at.slice(0, 16)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewFile(f);
                          }}
                          className="p-1 rounded hover:bg-[var(--ts-hover)] text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] cursor-pointer"
                          title="Preview metadata"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownload(f);
                          }}
                          className="p-1 rounded hover:bg-[var(--ts-hover)] text-[#4C8DFF] cursor-pointer"
                          title="Download file"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={!allowDelete}
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteChannelFile(f.file_id);
                            if (previewFile?.file_id === f.file_id) setPreviewFile(null);
                          }}
                          className="p-1 rounded hover:bg-[#E45B65]/15 text-[#E45B65] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          title="Delete file"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {files.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--ts-text-secondary)]">
                    No files uploaded to #{channel?.channel_name} matching your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* File Preview Box */}
        {previewFile && (
          <div className="p-3.5 rounded-xl border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] flex items-center justify-between gap-4 text-xs">
            <div className="space-y-1">
              <div className="font-semibold text-[var(--ts-text-primary)]">
                Preview: {previewFile.file_name}
              </div>
              <div className="text-[11px] text-[var(--ts-text-secondary)] font-mono-data">
                ID #{previewFile.file_id} · {previewFile.media_type} · {formatBytes(previewFile.file_size)} · Uploaded {previewFile.uploaded_at}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleDownload(previewFile)}
              className="px-3 py-1.5 rounded-lg bg-[#4C8DFF] text-white font-semibold cursor-pointer shrink-0"
            >
              Download
            </button>
          </div>
        )}
      </div>
    </ModalBackdrop>
  );
};
