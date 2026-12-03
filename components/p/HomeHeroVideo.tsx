'use client';

import { useEffect, useRef, useState } from 'react';

const MOBILE_SRC = '/video/home-hero-mobile.mp4?v=3';
const DESKTOP_SRC = '/video/home-hero-desktop-new.mp4';
const MOBILE_POSTER = '/images/banners/home-hero-mobile-poster.jpg';
const DESKTOP_POSTER = '/images/banners/home-hero-desktop-new-poster.jpg';

/**
 * Instant-loading background hero video:
 * - Renders an eager <picture> poster at 0ms behind the video (zero black flash).
 * - Keeps <video> at opacity 0 until actual playback starts, so mobile browsers (iOS Low Power Mode,
 *   Android Data Saver, etc.) can never show a playable video play-button icon over the banner.
 * - Serves a 262 KB fast-start vertical MP4 on mobile (≤768px) and a 1.4 MB fast-start 720p MP4 on desktop.
 */
export default function HomeHeroVideo({ className }: { className?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string>('');
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const sync = () => {
      setPlaying(false);
      setSrc(mq.matches ? MOBILE_SRC : DESKTOP_SRC);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !src) return;

    // Ensure strict muted + playsinline DOM attributes for iOS Safari / Android Chrome autoplay
    v.defaultMuted = true;
    v.muted = true;
    v.playsInline = true;
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');

    let cancelled = false;
    const tryPlay = () => {
      if (cancelled || !v) return;
      v.muted = true;
      const p = v.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    };

    v.load();
    tryPlay();

    const onReady = () => tryPlay();
    const onVisible = () => {
      if (document.visibilityState === 'visible') tryPlay();
    };
    const onFirstInteract = () => {
      tryPlay();
      window.removeEventListener('touchstart', onFirstInteract);
      window.removeEventListener('pointerdown', onFirstInteract);
      window.removeEventListener('scroll', onFirstInteract);
    };

    v.addEventListener('loadeddata', onReady);
    v.addEventListener('canplay', onReady);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('touchstart', onFirstInteract, { passive: true, once: true });
    window.addEventListener('pointerdown', onFirstInteract, { passive: true, once: true });
    window.addEventListener('scroll', onFirstInteract, { passive: true, once: true });

    return () => {
      cancelled = true;
      v.removeEventListener('loadeddata', onReady);
      v.removeEventListener('canplay', onReady);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('touchstart', onFirstInteract);
      window.removeEventListener('pointerdown', onFirstInteract);
      window.removeEventListener('scroll', onFirstInteract);
    };
  }, [src]);

  return (
    <>
      <picture aria-hidden="true">
        <source media="(max-width: 768px)" srcSet={MOBILE_POSTER} />
        <img
          src={DESKTOP_POSTER}
          alt=""
          className={className}
          fetchPriority="high"
          decoding="async"
          style={{ pointerEvents: 'none' }}
        />
      </picture>
      <video
        ref={videoRef}
        className={className}
        src={src || undefined}
        autoPlay
        muted
        loop
        playsInline
        controls={false}
        disablePictureInPicture
        disableRemotePlayback
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        onPlaying={() => setPlaying(true)}
        style={{
          opacity: playing ? 1 : 0,
          transition: 'opacity .35s ease',
          pointerEvents: 'none',
        }}
      />
    </>
  );
}
