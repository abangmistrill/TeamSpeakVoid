import React, { useEffect } from 'react';
import { useVoipStore } from '../hooks/useVoipStore';

export const ContextMenu: React.FC = () => {
  const { contextMenu, closeContextMenu } = useVoipStore();

  useEffect(() => {
    if (!contextMenu) return;
    const handleClose = () => closeContextMenu();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeContextMenu();
    };
    window.addEventListener('click', handleClose);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('click', handleClose);
      window.removeEventListener('keydown', handleKey);
    };
  }, [contextMenu, closeContextMenu]);

  if (!contextMenu) return null;

  return (
    <div
      className="fixed z-50 min-w-[196px] py-1.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] shadow-2xl text-xs text-[var(--ts-text-primary)] select-none"
      style={{ left: contextMenu.x, top: contextMenu.y }}
      onClick={(e) => e.stopPropagation()}
    >
      {contextMenu.items.map((item) => (
        <React.Fragment key={item.id}>
          {item.dividerBefore && <div className="my-1 border-t border-[var(--ts-border)]" />}
          <button
            type="button"
            disabled={item.disabled}
            onClick={() => {
              if (!item.disabled) {
                item.onClick();
                closeContextMenu();
              }
            }}
            className={`w-full text-left px-3 py-1.5 flex items-center justify-between transition-colors ${
              item.disabled
                ? 'opacity-40 cursor-not-allowed'
                : item.danger
                ? 'text-[#E45B65] hover:bg-[#E45B65]/12 cursor-pointer'
                : 'hover:bg-[var(--ts-hover)] cursor-pointer'
            }`}
          >
            <span className="truncate">{item.label}</span>
          </button>
        </React.Fragment>
      ))}
    </div>
  );
};
