import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useVoipStore } from '../hooks/useVoipStore';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useVoipStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
      {toasts.map((t) => {
        const Icon =
          t.variant === 'success'
            ? CheckCircle2
            : t.variant === 'warning'
            ? AlertTriangle
            : t.variant === 'error'
            ? XCircle
            : Info;
        const accentColor =
          t.variant === 'success'
            ? 'text-[#38C77B]'
            : t.variant === 'warning'
            ? 'text-[#F5B942]'
            : t.variant === 'error'
            ? 'text-[#E45B65]'
            : 'text-[#4C8DFF]';

        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border border-[var(--ts-border)] bg-[var(--ts-bg-panel)] shadow-xl text-xs"
          >
            <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${accentColor}`} />
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-[var(--ts-text-primary)]">{t.title}</div>
              {t.message && (
                <div className="text-[var(--ts-text-secondary)] mt-0.5 leading-relaxed">
                  {t.message}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-[var(--ts-text-secondary)] hover:text-[var(--ts-text-primary)] p-0.5 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
