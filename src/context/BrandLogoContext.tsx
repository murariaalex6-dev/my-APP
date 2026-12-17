import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { BUCKETS, getPublicStorageUrl } from '../lib/storage';

export const DEFAULT_STATIC_LOGO_SRC = '/assets/aistudio/Alex_logo_83c192b7.jpeg';
export type BrandShowcaseMode = 'video' | 'image';

interface BrandLogoContextValue {
  brandLogoPath: string | null;
  logoSrc: string;
  showcaseMode: BrandShowcaseMode;
  isCustomLogo: boolean;
  setBrandConfig: (next: {
    brandLogoPath?: string | null;
    showcaseMode?: BrandShowcaseMode;
  }) => void;
}

const BrandLogoContext = createContext<BrandLogoContextValue>({
  brandLogoPath: null,
  logoSrc: DEFAULT_STATIC_LOGO_SRC,
  showcaseMode: 'video',
  isCustomLogo: false,
  setBrandConfig: () => {},
});

interface BrandLogoProviderProps {
  siteSettings?: Record<string, unknown>;
  children: React.ReactNode;
}

export const BrandLogoProvider: React.FC<BrandLogoProviderProps> = ({
  siteSettings,
  children,
}) => {
  const [brandLogoPath, setBrandLogoPath] = useState<string | null>(null);
  const [showcaseMode, setShowcaseMode] = useState<BrandShowcaseMode>('video');

  useEffect(() => {
    if (!siteSettings) return;
    const rawPath = siteSettings.brand_logo_path;
    if (typeof rawPath === 'string' && rawPath.trim()) {
      setBrandLogoPath(rawPath.trim());
    } else if (rawPath === null || rawPath === '') {
      setBrandLogoPath(null);
    }

    const rawMode = siteSettings.brand_showcase_mode;
    if (rawMode === 'image' || rawMode === 'video') {
      setShowcaseMode(rawMode);
    }
  }, [siteSettings]);

  const setBrandConfig = useCallback(
    (next: { brandLogoPath?: string | null; showcaseMode?: BrandShowcaseMode }) => {
      if (next.brandLogoPath !== undefined) {
        setBrandLogoPath(next.brandLogoPath || null);
      }
      if (next.showcaseMode !== undefined) {
        setShowcaseMode(next.showcaseMode);
      }
    },
    []
  );

  const value = useMemo<BrandLogoContextValue>(() => {
    const resolved = brandLogoPath
      ? getPublicStorageUrl(BUCKETS.SITE_ASSETS, brandLogoPath)
      : null;
    return {
      brandLogoPath,
      logoSrc: resolved || DEFAULT_STATIC_LOGO_SRC,
      showcaseMode,
      isCustomLogo: Boolean(resolved),
      setBrandConfig,
    };
  }, [brandLogoPath, showcaseMode, setBrandConfig]);

  return (
    <BrandLogoContext.Provider value={value}>{children}</BrandLogoContext.Provider>
  );
};

export function useBrandLogo(): BrandLogoContextValue {
  return useContext(BrandLogoContext);
}
