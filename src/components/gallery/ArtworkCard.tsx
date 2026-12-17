import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import type { Artwork } from '../../types/database';
import { BUCKETS, getPublicStorageUrl } from '../../lib/storage';
import { ArtworkImage } from '../ui/ArtworkImage';
import { GlassSpotlight } from '../motion/MotionPrimitives';

interface ArtworkCardProps {
  artwork: Artwork;
  featuredLayout?: boolean;
}

const SPRING_CONFIG = { stiffness: 240, damping: 22, mass: 0.5 };

export const ArtworkCard: React.FC<ArtworkCardProps> = ({
  artwork,
  featuredLayout = false,
}) => {
  const imageUrl = getPublicStorageUrl(BUCKETS.PUBLIC_ARTWORK, artwork.artwork_image_path);
  const reduced = useReducedMotion();

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  const rotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [5.5, -5.5]), SPRING_CONFIG);
  const rotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-5.5, 5.5]), SPRING_CONFIG);
  const magnetX = useSpring(useTransform(pointerX, [-0.5, 0.5], [-6, 6]), SPRING_CONFIG);
  const magnetY = useSpring(useTransform(pointerY, [-0.5, 0.5], [-6, 6]), SPRING_CONFIG);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerX.set((e.clientX - rect.left) / rect.width - 0.5);
    pointerY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <article className="group flex flex-col">
      <Link
        to={`/artwork/${artwork.slug}`}
        className="block focus-visible:outline-2 focus-visible:outline-[#245BFF] rounded-2xl"
      >
        <motion.div
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          whileHover={reduced ? undefined : { scale: 1.015 }}
          whileTap={reduced ? undefined : { scale: 0.99 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          style={
            reduced
              ? undefined
              : {
                  rotateX,
                  rotateY,
                  x: magnetX,
                  y: magnetY,
                  transformPerspective: 1100,
                }
          }
          className="will-change-transform rounded-2xl"
        >
          <GlassSpotlight className="p-2.5 sm:p-3 transition-shadow duration-300 group-hover:shadow-[0_28px_60px_-22px_rgba(36,91,255,0.22)]">
            <div className="relative overflow-hidden rounded-xl bg-white">
              <ArtworkImage
                src={imageUrl}
                alt={artwork.alt_text || artwork.title}
                title={artwork.title}
                aspectClassName={featuredLayout ? 'aspect-[4/4.6]' : 'aspect-[4/5]'}
                imgClassName="object-cover w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.035]"
              />
            </div>

            <div className="pt-4 pb-1.5 px-1.5 space-y-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-display text-lg sm:text-xl font-medium text-[#101D40] group-hover:text-[#245BFF] transition-colors">
                  {artwork.title}
                </h3>
                <ArrowUpRight
                  className="w-4 h-4 text-[#245BFF] shrink-0 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300"
                  aria-hidden="true"
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#52607D]">
                {artwork.category?.name && <span>{artwork.category.name}</span>}
                {artwork.category?.name && (artwork.medium || artwork.year) && (
                  <span aria-hidden="true">&middot;</span>
                )}
                {artwork.medium && <span>{artwork.medium}</span>}
                {artwork.medium && artwork.year && <span aria-hidden="true">&middot;</span>}
                {artwork.year && <span className="tabular-nums">{artwork.year}</span>}
                {artwork.comparison_image_path && (
                  <>
                    <span aria-hidden="true">&middot;</span>
                    <span className="text-[#245BFF] font-medium">Study comparison</span>
                  </>
                )}
              </div>
            </div>
          </GlassSpotlight>
        </motion.div>
      </Link>
    </article>
  );
};
