'use client';

import { useEffect, useRef, useState } from 'react';

const MOBILE_SRC = '/video/home-hero-mobile.mp4?v=2';
const DESKTOP_SRC = '/video/home-hero.mp4';
const MOBILE_POSTER = '/images/banners/home-hero-mobile-poster.jpg';
const DESKTOP_POSTER = '/images/banners/home-hero-poster.jpg';

/**
 * Serves the dedicated vertical fast-start MP4 + vertical poster on mobile (≤768px)
 * and the full 1080p horizontal loop on desktop.
 */
export default function HomeHeroVideo({ className }: { className?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [mode, setMode] = useState<'mobile' | 'desktop' | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const sync = () => setMode(mq.matches ? 'mobile' : 'desktop');
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const src = mode === 'mobile' ? MOBILE_SRC : mode === 'desktop' ? DESKTOP_SRC : '';
  const poster = mode === 'mobile' ? MOBILE_POSTER : DESKTOP_POSTER;

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !src) return;
    v.load();
    void v.play().catch(() => {});
  }, [src]);

  return (
    <video
      ref={videoRef}
      className={className}
      src={src || undefined}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      poster={poster}
      aria-hidden="true"
    />
  );
}
