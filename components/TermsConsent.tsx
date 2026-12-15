'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Check, FileText, ShieldCheck, X } from 'lucide-react';
import { FULL_TERMS_SECTIONS, NO_REFUND_NOTICE, STUDIO_TERMS } from '@/lib/terms';
import styles from './TermsConsent.module.css';

export default function TermsConsent({
  variant = 'training',
  checked,
  onChange,
}: {
  variant?: 'studio' | 'training';
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const isStudio = variant === 'studio';

  useEffect(() => {
    if (!modalOpen) return;
    window.__lenis?.stop();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.__lenis?.start();
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [modalOpen]);

  const modalNode =
    modalOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            className={styles.backdrop}
            role="dialog"
            aria-modal="true"
            aria-labelledby="rk-terms-modal-title"
            data-lenis-prevent
            onClick={e => {
              if (e.target === e.currentTarget) setModalOpen(false);
            }}
          >
            <div className={styles.modal} onClick={e => e.stopPropagation()}>
              <div className={styles.modalHead}>
                <div>
                  <span className={styles.modalEyebrow}>
                    <ShieldCheck size={13} aria-hidden="true" />{' '}
                    {isStudio
                      ? 'RAKVIH Digital · Podcast Studio Terms (9 Points)'
                      : 'RAKVIH Digital · Complete Terms (15 Sections)'}
                  </span>
                  <h3 id="rk-terms-modal-title">
                    {isStudio ? 'Podcast Studio Terms & Conditions' : 'Terms & Conditions'}
                  </h3>
                  <p>
                    {isStudio
                      ? 'Please review the 9 Podcast Studio terms before completing your booking payment.'
                      : 'Please review all 15 sections of our Terms & Conditions before completing payment.'}
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.closeBtn}
                  aria-label="Close Terms and Conditions"
                  onClick={() => setModalOpen(false)}
                >
                  <X size={18} />
                </button>
              </div>

              <div className={styles.modalBody} data-lenis-prevent>
                {!isStudio && (
                  <div className={styles.noRefund} role="note">
                    <AlertTriangle size={16} aria-hidden="true" />
                    <p><strong>{NO_REFUND_NOTICE.title}:</strong> {NO_REFUND_NOTICE.body}</p>
                  </div>
                )}
                {isStudio ? (
                  <ol className={styles.termsList}>
                    {STUDIO_TERMS.map((item, idx) => (
                      <li key={item.title} className={styles.termItem}>
                        <span className={styles.termNum}>{String(idx + 1).padStart(2, '0')}</span>
                        <div className={styles.termContent}>
                          <strong>{item.title}</strong>
                          <p>{item.body}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <ol className={styles.termsList}>
                    {FULL_TERMS_SECTIONS.map((sec, idx) => (
                      <li key={sec.id} className={styles.termItem}>
                        <span className={styles.termNum}>{String(idx + 1).padStart(2, '0')}</span>
                        <div className={styles.termContent}>
                          <strong>{sec.title}</strong>
                          {sec.intro && <p className={styles.termIntro}>{sec.intro}</p>}
                          {sec.paragraphs?.map(p => (
                            <p key={p}>{p}</p>
                          ))}
                          {sec.items && (
                            <ol className={styles.subList}>
                              {sec.items.map(item => (
                                <li key={item.title}>
                                  <b>{item.title} —</b> {item.body}
                                </li>
                              ))}
                            </ol>
                          )}
                          {sec.bullets && (
                            <ul className={styles.subBullets}>
                              {sec.bullets.map(b => (
                                <li key={b}>{b}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <div className={styles.modalFoot}>
                <button
                  type="button"
                  className={styles.cancelBtn}
                  onClick={() => setModalOpen(false)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className={styles.agreeBtn}
                  onClick={() => {
                    onChange(true);
                    setModalOpen(false);
                  }}
                >
                  <Check size={16} strokeWidth={2.6} />
                  <span>I Agree &amp; Continue</span>
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <div className={`${styles.consentBox} ${checked ? styles.consentBoxChecked : ''}`}>
        <label className={styles.checkRow}>
          <input
            type="checkbox"
            className={styles.nativeInput}
            checked={checked}
            onChange={e => onChange(e.target.checked)}
          />
          <span className={`${styles.customBox} ${checked ? styles.customBoxOn : ''}`} aria-hidden="true">
            {checked && <Check size={13} strokeWidth={3} />}
          </span>
          <span className={styles.consentText}>
            I have read and agree to the{' '}
            <button
              type="button"
              className={styles.termsTrigger}
              onClick={e => {
                e.preventDefault();
                e.stopPropagation();
                setModalOpen(true);
              }}
            >
              <FileText size={13} aria-hidden="true" />
              <span>Terms &amp; Conditions</span>
            </button>
            <span className={styles.requiredMark}> *</span>
          </span>
        </label>
        {!isStudio && (
          <p className={styles.noRefundLine}>
            <AlertTriangle size={13} aria-hidden="true" /> No refund: all payments, including the ₹500 seat reservation, are non-refundable.
          </p>
        )}
        <p className={styles.consentHint}>
          {checked
            ? 'Terms accepted — you can now proceed with Razorpay payment.'
            : isStudio
              ? 'Click Terms & Conditions to review the 9 studio terms and agree before paying.'
              : 'Click Terms & Conditions to review all 15 sections and agree before paying.'}
        </p>
      </div>

      {modalNode}
    </>
  );
}
