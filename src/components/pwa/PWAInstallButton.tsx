import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useToast } from '../ui/ToastProvider';

interface PWAInstallButtonProps {
  variant?: 'glass' | 'cobalt' | 'link';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'glass',
  className = '',
}) => {
  const { canInstallNatively, isIOS, isInstalled, promptInstall } = usePWAInstall();
  const { notify } = useToast();
  const [showInstructions, setShowInstructions] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (canInstallNatively) {
      const accepted = await promptInstall();
      if (accepted) {
        notify({
          tone: 'success',
          title: 'Alex Arts installed',
          description: 'The exhibition is now ready from your home screen.',
        });
      }
      return;
    }
    setShowInstructions(true);
  };

  const buttonClasses =
    variant === 'cobalt'
      ? 'inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#245BFF] hover:bg-[#1B49D8] text-white text-xs font-semibold rounded-xl shadow-[0_8px_22px_-6px_rgba(36,91,255,0.45)] transition-all cursor-pointer whitespace-nowrap'
      : variant === 'link'
        ? 'inline-flex items-center gap-1.5 text-sm font-medium text-[#245BFF] hover:text-[#1B49D8] transition-colors cursor-pointer whitespace-nowrap'
        : 'inline-flex items-center justify-center gap-2 px-4 py-2.5 glass-panel-subtle hover:border-[#245BFF]/35 text-[#101D40] hover:text-[#245BFF] text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`${buttonClasses} ${className}`}
        aria-label="Install Alex Arts app"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Install App</span>
      </button>

      {showInstructions &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-title"
            className="fixed inset-0 z-50 bg-[#101D40]/25 backdrop-blur-md flex items-end sm:items-center justify-center p-4"
            onClick={() => setShowInstructions(false)}
          >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md glass-panel rounded-2xl p-6 space-y-4 bg-white/95 shadow-[0_24px_60px_rgba(16,29,64,0.2)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#DCE8FF]/80 border border-[#245BFF]/20 flex items-center justify-center text-[#245BFF]">
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="pwa-install-title" className="font-display text-lg font-semibold text-[#101D40]">
                    Install Alex Arts
                  </h2>
                  <p className="text-xs text-[#52607D]">Add to your phone home screen</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                aria-label="Close install guide"
                className="w-9 h-9 rounded-xl hover:bg-[#F4F8FF] text-[#52607D] hover:text-[#101D40] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-[#171C2B]/85 leading-relaxed pt-1">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#245BFF] mt-0.5">01</span>
                  <span>
                    Tap the <strong className="text-[#101D40] inline-flex items-center gap-1">Share <Share className="w-3.5 h-3.5 text-[#245BFF]" aria-hidden="true" /></strong> button in Safari&apos;s bottom toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#245BFF] mt-0.5">02</span>
                  <span>
                    Scroll down and select <strong className="text-[#101D40]">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#245BFF] mt-0.5">03</span>
                  <span>
                    Tap <strong className="text-[#101D40]">Add</strong> to launch Alex Arts like a native app.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-[#171C2B]/85 leading-relaxed pt-1">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#245BFF] mt-0.5">01</span>
                  <span>
                    Open your browser menu (<strong className="text-[#101D40]">&#8942;</strong> in Chrome or Edge).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#245BFF] mt-0.5">02</span>
                  <span>
                    Select <strong className="text-[#101D40]">Install app</strong> or <strong className="text-[#101D40]">Add to Home screen</strong>.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              className="w-full py-3 bg-[#245BFF] hover:bg-[#1B49D8] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              Got It
            </button>
          </div>
          </div>,
          document.body
        )}
    </>
  );
};
