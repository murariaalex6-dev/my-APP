import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { ExhibitionLoader } from './ExhibitionLoader';

interface ArtworkImageProps {
  src: string | null | undefined;
  alt: string;
  title?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  aspectClassName?: string;
}

export const ArtworkImage: React.FC<ArtworkImageProps> = ({
  src,
  alt,
  title,
  className = '',
  imgClassName = 'object-cover w-full h-full',
  priority = false,
  aspectClassName = 'aspect-[4/5]',
}) => {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    return (
      <div
        className={`relative overflow-hidden bg-[#F4F8FF] border border-[#245BFF]/12 flex flex-col items-center justify-center p-6 text-center rounded-xl ${aspectClassName} ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="w-5 h-5 text-[#245BFF] mb-2" aria-hidden="true" />
        <p className="font-display text-lg text-[#101D40]">{title || alt}</p>
        <p className="text-xs text-[#52607D] mt-1">Image awaiting exhibition upload</p>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#F7FAFF] rounded-xl ${aspectClassName} ${className}`}>
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/90 z-10">
          <ExhibitionLoader mode="compact" size="sm" label="" />
        </div>
      )}
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setLoaded(true);
          setErrored(true);
        }}
        className={`${imgClassName} transition-opacity duration-500 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};
