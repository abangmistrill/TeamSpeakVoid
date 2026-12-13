import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalBackdropProps {
  title: string;
  subtitle?: string;
  maxWidth?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export const ModalBackdrop: React.FC<ModalBackdropProps> = ({
  title,
  subtitle,
  maxWidth = 'max-w-lg',
  onClose,
  children,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidth} max-h-[88vh] flex flex-col rounded-xl border border-[var(--ts-border)] bg-[var(--ts-bg-secondary)] shadow-2xl overflow-hidden`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[var(--ts-border)] bg-[var(--ts-bg-sidebar)] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[var(--ts-text-primary)] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[11px] text-[var(--ts-text-secondary)] mt-0.5 truncate">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] hover:bg-[var(--ts-hover)] cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};
