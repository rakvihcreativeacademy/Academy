'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Award, BadgePercent, MonitorSmartphone, Users, X } from 'lucide-react';
import Link from '@/components/SiteLink';
import { fontVars, heroFontVars } from '@/lib/fonts';
import { DEFAULT_VIDEO_EDITING_OFFERING as VE, discountPercent, formatInr } from '@/lib/payments';
import styles from './LiveCoursePopup.module.css';

const dismissalKey = 'rk-live-course-dismissed-until';
const POPUP_INTERVAL_MS = 3 * 60 * 1000; // 3 minutes
const FORM_QUIET_MS = 60 * 1000; // never interrupt within 60s of typing/interacting in any form
const SUPPRESSED_ROUTE_RE = /^\/(courses\/[^/]+|admissions|login|register)(\/|$)/;

function isUserBusyInFormOrModal(lastFormInteractionAt: number) {
  if (Date.now() - lastFormInteractionAt < FORM_QUIET_MS) return true;

  // Never interrupt if any dialog, checkout modal, auth modal, course gate, or Razorpay overlay is open.
  if (document.documentElement.classList.contains('rk-auth-open')) return true;
  if (
    document.querySelector(
      '[role="dialog"], [aria-modal="true"], .pm-pay-backdrop, .pm-pay-modal, .razorpay-container, [data-course-gate], .pm-student-auth[open]',
    )
  ) {
    return true;
  }

  // Never interrupt if focus is inside any form input, select, textarea, or editable field.
  const active = document.activeElement as HTMLElement | null;
  if (active) {
    const tag = active.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active.isContentEditable) return true;
    if (active.closest('form')) return true;
  }

  return false;
}

export default function LiveCoursePopup() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const dismissedUntil = useRef(0);
  const lastFormInteractionAt = useRef(0);

  // Track any typing or focus inside forms so the promo popup never interrupts registration or checkout.
  useEffect(() => {
    const markFormActivity = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable || target.closest('form')) {
        lastFormInteractionAt.current = Date.now();
      }
    };
    document.addEventListener('focusin', markFormActivity, true);
    document.addEventListener('input', markFormActivity, true);
    document.addEventListener('change', markFormActivity, true);
    return () => {
      document.removeEventListener('focusin', markFormActivity, true);
      document.removeEventListener('input', markFormActivity, true);
      document.removeEventListener('change', markFormActivity, true);
    };
  }, []);

  const setCooldown = () => {
    dismissedUntil.current = Date.now() + POPUP_INTERVAL_MS;
    try {
      localStorage.setItem(dismissalKey, String(dismissedUntil.current));
    } catch { /* Keep the dismissal in memory. */ }
  };

  useEffect(() => {
    const currentPath = pathname || location.pathname;
    if (SUPPRESSED_ROUTE_RE.test(currentPath)) {
      setOpen(false);
      return;
    }
    if (open) return;

    let timer: number;
    function schedule() {
      const pathNow = pathname || location.pathname;
      if (SUPPRESSED_ROUTE_RE.test(pathNow)) return;

      let until = dismissedUntil.current;
      try {
        until = Math.max(until, Number(localStorage.getItem(dismissalKey)) || 0);
      } catch { /* The in-memory timer still works. */ }

      const delay = until - Date.now();
      if (delay > 0) {
        timer = window.setTimeout(schedule, delay);
        return;
      }
      if (isUserBusyInFormOrModal(lastFormInteractionAt.current)) {
        timer = window.setTimeout(schedule, 3000);
        return;
      }
      setCooldown();
      setOpen(true);
    }

    timer = window.setTimeout(schedule, 450);
    return () => window.clearTimeout(timer);
  }, [open, pathname]);

  const close = () => {
    setCooldown();
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    window.__lenis?.stop();
    const prevHtml = document.documentElement.style.overflow;
    const prevBody = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.__lenis?.start();
      document.documentElement.style.overflow = prevHtml;
      document.body.style.overflow = prevBody;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`${styles.backdrop} ${fontVars} ${heroFontVars}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pm-promo-title"
      data-lenis-prevent
      onClick={e => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className={styles.frame}>
        <div className={styles.modal}>
          <span className={styles.stars} aria-hidden="true" />
          <span className={styles.lensDeco} aria-hidden="true"><i /><i /><i /></span>
          <button type="button" className={styles.close} aria-label="Close live course announcement" onClick={close}>
            <X size={16} strokeWidth={2.2} />
          </button>

          <div className={styles.body}>
            <span className={styles.live}><b><i /> Live</b> Admissions open</span>
            <h2 id="pm-promo-title" className={styles.title}>
              Professional <em>Video Editing</em>
            </h2>
            <p className={styles.desc}>
              Master Adobe Premiere Pro, colour grading, sound design and real post-production workflows from scratch.
            </p>

            <ul className={styles.points}>
              <li>
                <span className={styles.ico} aria-hidden="true"><BadgePercent size={17} strokeWidth={2} /></span>
                <div className={styles.price}>
                  <s aria-label={`MRP ${formatInr(Number(VE.mrp_inr))}`}>{formatInr(Number(VE.mrp_inr))}</s>
                  <b>{discountPercent(VE)}% off</b>
                  <strong>{formatInr(VE.price_inr)}</strong>
                </div>
              </li>
              <li>
                <span className={styles.ico} aria-hidden="true"><Users size={17} strokeWidth={2} /></span>
                <div>
                  <strong>Live Project Training with Trainer Assistance</strong>
                  <span>Edit a real project with your trainer guiding every stage</span>
                </div>
              </li>
              <li>
                <span className={styles.ico} aria-hidden="true"><Award size={17} strokeWidth={2} /></span>
                <div>
                  <strong>Certificate in 45 days</strong>
                  <span>RAKVIH course-completion certificate when you finish</span>
                </div>
              </li>
              <li>
                <span className={styles.ico} aria-hidden="true"><MonitorSmartphone size={17} strokeWidth={2} /></span>
                <div>
                  <strong>Offline &amp; Online Classes</strong>
                  <span>Learn at our Bengaluru studio or join online</span>
                </div>
              </li>
            </ul>

            <div className={styles.actions}>
              <Link href="/courses/video-editing" className={styles.primary} onClick={close}>
                View course <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
