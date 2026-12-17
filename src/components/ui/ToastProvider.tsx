import React, { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { LUXURY_EASE } from '../motion/MotionPrimitives';

type ToastTone = 'success' | 'info' | 'error';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  notify: (toast: Omit<ToastItem, 'id'> & { durationMs?: number }) => void;
}

const ToastContext = createContext<ToastContextValue>({
  notify: () => {},
});

export const useToast = () => useContext(ToastContext);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const reduced = useReducedMotion();

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    ({
      title,
      description,
      tone = 'info',
      durationMs = 4200,
    }: Omit<ToastItem, 'id'> & { durationMs?: number }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, description, tone }]);
      window.setTimeout(() => {
        dismiss(id);
      }, durationMs);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}

      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed top-22 right-4 sm:right-6 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((item) => {
            const Icon =
              item.tone === 'success'
                ? CheckCircle2
                : item.tone === 'error'
                  ? AlertCircle
                  : Info;
            const iconColor =
              item.tone === 'success'
                ? 'text-[#245BFF]'
                : item.tone === 'error'
                  ? 'text-rose-600'
                  : 'text-[#7554E8]';

            return (
              <motion.div
                key={item.id}
                layout={!reduced}
                initial={
                  reduced ? false : { opacity: 0, y: -12, scale: 0.96, filter: 'blur(4px)' }
                }
                animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                exit={
                  reduced ? undefined : { opacity: 0, y: -8, scale: 0.96, filter: 'blur(4px)' }
                }
                transition={{ duration: 0.28, ease: LUXURY_EASE }}
                role="status"
                className="pointer-events-auto glass-panel bg-white/95 rounded-2xl p-3.5 pr-4 shadow-[0_18px_40px_-14px_rgba(16,29,64,0.22)] flex items-start gap-3"
              >
                <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
                <div className="flex-1 min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-[#101D40] leading-snug">
                    {item.title}
                  </p>
                  {item.description && (
                    <p className="text-[11px] text-[#52607D] leading-snug">
                      {item.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="w-6 h-6 rounded-lg hover:bg-[#F4F8FF] text-[#52607D] hover:text-[#101D40] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};
