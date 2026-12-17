import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-white/95 backdrop-blur-xl border border-[#245BFF]/25 shadow-[0_12px_30px_rgba(16,29,64,0.14)] flex items-center gap-2 text-xs font-medium text-[#101D40] whitespace-nowrap"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#245BFF] shrink-0" aria-hidden="true" />
      <span>Offline mode &middot; Cached exhibition available</span>
    </div>
  );
};
