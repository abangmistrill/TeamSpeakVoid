import React, { useRef, useState } from 'react';
import { PanelLeft, Users } from 'lucide-react';
import { useVoipStore } from '../hooks/useVoipStore';
import { AnalyticsView } from './AnalyticsView';
import { ChannelSidebar } from './ChannelSidebar';
import { ContextMenu } from './ContextMenu';
import { HomeView } from './HomeView';
import { MemberSidebar } from './MemberSidebar';
import { ServerRail } from './ServerRail';
import { ToastContainer } from './ToastContainer';
import { TopMenuBar } from './TopMenuBar';
import { VoiceChannelView } from './VoiceChannelView';
import { VoiceControlBar } from './VoiceControlBar';
import { BanListModal } from './modals/BanListModal';
import { ChannelModal } from './modals/ChannelModal';
import { ConnectModal } from './modals/ConnectModal';
import { FileBrowserModal } from './modals/FileBrowserModal';
import { ConfirmModal, HelpModal } from './modals/HelpAndConfirmModals';
import { PermissionsModal } from './modals/PermissionsModal';
import { ServerInfoModal } from './modals/ServerInfoModal';
import { ServerModal } from './modals/ServerModal';
import { SessionHistoryModal } from './modals/SessionHistoryModal';
import { SettingsModal } from './modals/SettingsModal';
import { UserProfileModal } from './modals/UserProfileModal';

export const AppShell: React.FC = () => {
  const { activeViewMode, activeModal, setActiveModal } = useVoipStore();

  const [channelWidth, setChannelWidth] = useState(264);
  const [memberWidth, setMemberWidth] = useState(236);
  const [showMobileChannels, setShowMobileChannels] = useState(false);
  const [showMembers, setShowMembers] = useState(true);

  const draggingRef = useRef<'left' | 'right' | null>(null);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggingRef.current) return;
    if (draggingRef.current === 'left') {
      // ServerRail is 56px wide
      const next = Math.min(360, Math.max(210, e.clientX - 56));
      setChannelWidth(next);
    } else if (draggingRef.current === 'right') {
      const next = Math.min(320, Math.max(196, window.innerWidth - e.clientX));
      setMemberWidth(next);
    }
  };

  const stopDragging = () => {
    draggingRef.current = null;
  };

  const closeModal = () => setActiveModal(null);

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseUp={stopDragging}
      onMouseLeave={stopDragging}
      className="h-screen w-screen flex flex-col overflow-hidden bg-[var(--ts-bg-main)] text-[var(--ts-text-primary)]"
    >
      {/* 1. App Menu / Title Bar */}
      <TopMenuBar
        showMembers={showMembers}
        onToggleMembers={() => setShowMembers((s) => !s)}
      />

      {/* Responsive Quick Strip for Narrow Viewports */}
      <div className="md:hidden px-3 py-1.5 border-b border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={() => setShowMobileChannels((s) => !s)}
          className="h-7 px-2.5 rounded-md border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] flex items-center gap-1.5 text-[var(--ts-text-primary)] font-medium whitespace-nowrap cursor-pointer"
        >
          <PanelLeft className="w-3.5 h-3.5 text-[#4C8DFF]" />
          <span>{showMobileChannels ? 'Hide Channels' : 'Channels'}</span>
        </button>

        {activeViewMode === 'server' && (
          <button
            type="button"
            onClick={() => setShowMembers((s) => !s)}
            className="h-7 px-2.5 rounded-md border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] flex items-center gap-1.5 text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] whitespace-nowrap cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            <span>{showMembers ? 'Hide Members' : 'Members'}</span>
          </button>
        )}
      </div>

      {/* 2. Middle 4-Panel Desktop Workspace */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Far-Left Server Rail */}
        <ServerRail />

        {/* Channel Tree Sidebar (visible on md+ or toggled on small screens) */}
        <div
          className={`${
            showMobileChannels
              ? 'fixed inset-y-10 left-14 z-30 flex shadow-2xl'
              : 'hidden md:flex'
          }`}
        >
          <ChannelSidebar width={channelWidth} />
          {/* Left Panel Resizer */}
          <div
            onMouseDown={() => {
              draggingRef.current = 'left';
            }}
            className="hidden md:block w-1 cursor-col-resize hover:bg-[#4C8DFF]/60 transition-colors"
            title="Drag to resize channel sidebar"
          />
        </div>

        {/* Main Client Content Area */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col">
          {activeViewMode === 'home' && <HomeView />}
          {activeViewMode === 'server' && (
            <VoiceChannelView
              showMembers={showMembers}
              onToggleMembers={() => setShowMembers((s) => !s)}
            />
          )}
          {activeViewMode === 'analytics' && <AnalyticsView />}
        </div>

        {/* Right Panel Resizer + Members Sidebar */}
        {showMembers && activeViewMode === 'server' && (
          <div className="hidden xl:flex">
            <div
              onMouseDown={() => {
                draggingRef.current = 'right';
              }}
              className="w-1 cursor-col-resize hover:bg-[#4C8DFF]/60 transition-colors"
              title="Drag to resize members panel"
            />
            <MemberSidebar width={memberWidth} />
          </div>
        )}
      </div>

      {/* 3. Persistent Bottom Voice & Audio Control Bar */}
      <VoiceControlBar />

      {/* Context Menu & Toast System */}
      <ContextMenu />
      <ToastContainer />

      {/* Active Modals */}
      {activeModal?.type === 'connect' && (
        <ConnectModal prefillServerId={activeModal.prefillServerId} onClose={closeModal} />
      )}
      {activeModal?.type === 'server' && (
        <ServerModal
          mode={activeModal.mode}
          serverId={activeModal.serverId}
          onClose={closeModal}
        />
      )}
      {activeModal?.type === 'channel' && (
        <ChannelModal
          mode={activeModal.mode}
          serverId={activeModal.serverId}
          channelId={activeModal.channelId}
          parentChannelId={activeModal.parentChannelId}
          onClose={closeModal}
        />
      )}
      {activeModal?.type === 'files' && (
        <FileBrowserModal channelId={activeModal.channelId} onClose={closeModal} />
      )}
      {activeModal?.type === 'permissions' && (
        <PermissionsModal
          serverId={activeModal.serverId}
          initialGroupId={activeModal.initialGroupId}
          onClose={closeModal}
        />
      )}
      {activeModal?.type === 'bans' && (
        <BanListModal serverId={activeModal.serverId} onClose={closeModal} />
      )}
      {activeModal?.type === 'sessions' && (
        <SessionHistoryModal serverId={activeModal.serverId} onClose={closeModal} />
      )}
      {activeModal?.type === 'settings' && (
        <SettingsModal initialTab={activeModal.tab} onClose={closeModal} />
      )}
      {activeModal?.type === 'serverInfo' && (
        <ServerInfoModal serverId={activeModal.serverId} onClose={closeModal} />
      )}
      {activeModal?.type === 'userProfile' && (
        <UserProfileModal clientId={activeModal.clientId} onClose={closeModal} />
      )}
      {activeModal?.type === 'help' && <HelpModal onClose={closeModal} />}
      {activeModal?.type === 'confirm' && (
        <ConfirmModal
          title={activeModal.title}
          message={activeModal.message}
          confirmLabel={activeModal.confirmLabel}
          danger={activeModal.danger}
          onConfirm={activeModal.onConfirm}
          onClose={closeModal}
        />
      )}
    </div>
  );
};
