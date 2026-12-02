'use client';

import { useEffect, useRef, useState } from 'react';
import { GraduationCap, LogIn, Mic, Receipt, ShieldCheck, UserPlus, X } from 'lucide-react';
import AuthForm from '@/components/AuthForm';

export type StudentAuthMode = 'login' | 'register';

const AUTH_PERKS = [
  { icon: GraduationCap, title: 'Live Courses & Syllabus', desc: 'Unlock batches, curriculum & trainer mentorship' },
  { icon: Mic, title: '4K Podcast Studio', desc: 'Reserve slots with instant live availability' },
  { icon: Receipt, title: 'Instant Receipts', desc: 'Secure Razorpay checkout & GST invoices' },
];

export default function StudentAuthDialog({ mode, onChange, onClose }: {
  mode: StudentAuthMode;
  onChange: (mode: StudentAuthMode) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const registering = mode === 'register';
  const [next, setNext] = useState('');
  useEffect(() => { setNext(window.location.pathname + window.location.hash); }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    window.__lenis?.stop();
    dialog.showModal();
    return () => {
      window.__lenis?.start();
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="pm-student-auth"
      aria-labelledby="student-auth-title"
      data-lenis-prevent
      onClose={event => {
        window.__lenis?.start();
        if (!event.currentTarget.open) onClose();
      }}
      onClick={event => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <button type="button" className="pm-student-auth-close" aria-label="Close" onClick={() => dialogRef.current?.close()}>
        <X size={18} />
      </button>
      <div className="pm-student-auth-layout" data-lenis-prevent>
        <div className="pm-student-auth-media">
          <img
            className="pm-student-auth-image"
            src={registering ? '/images/banners/neon-register.jpg' : '/images/banners/neon-login.jpg'}
            alt=""
            loading="lazy"
            decoding="async"
          />
          <div className="pm-student-auth-media-overlay">
            <span className="pm-auth-brand-pill">
              <i className="pm-auth-live-dot" aria-hidden="true" />
              RAKVIH Digital · Studio &amp; Academy
            </span>

            <div className="pm-auth-media-copy">
              <h3>
                {registering ? (
                  <>Create, record &amp; <em>grow with us.</em></>
                ) : (
                  <>Welcome back to <em>the studio.</em></>
                )}
              </h3>

              <ul className="pm-auth-perks">
                {AUTH_PERKS.map(({ icon: Icon, title, desc }) => (
                  <li key={title}>
                    <span className="pm-auth-perk-ico" aria-hidden="true">
                      <Icon size={15} />
                    </span>
                    <span className="pm-auth-perk-txt">
                      <strong>{title}</strong>
                      <small>{desc}</small>
                    </span>
                  </li>
                ))}
              </ul>

              <div className="pm-auth-studio-bar" aria-hidden="true">
                <span>650+ sq. ft. Studio</span>
                <i />
                <span>4K Multi-Cam</span>
                <i />
                <span>Bengaluru</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pm-student-auth-body lg-card">
          <div className={`pm-auth-tabs${registering ? ' is-register' : ''}`} role="tablist" aria-label="Account mode">
            <span className="pm-auth-tab-slider" aria-hidden="true" />
            <button
              type="button"
              role="tab"
              aria-selected={!registering}
              className={'pm-auth-tab' + (!registering ? ' active' : '')}
              onClick={() => onChange('login')}
            >
              <LogIn size={14} aria-hidden="true" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={registering}
              className={'pm-auth-tab' + (registering ? ' active' : '')}
              onClick={() => onChange('register')}
            >
              <UserPlus size={14} aria-hidden="true" />
              <span>Sign Up</span>
            </button>
          </div>

          <div className="pm-auth-head">
            <h2 id="student-auth-title">
              {registering ? <>Create your <em>account</em></> : <>Welcome <em>back</em></>}
            </h2>
            <p className="pm-auth-sub">
              {registering
                ? 'Set up your free student & creator account in seconds.'
                : 'Sign in to access courses, batches, and Podcast Studio bookings.'}
            </p>
          </div>

          <AuthForm key={mode} registerMode={registering} next={next} onSuccess={() => dialogRef.current?.close()} />

          <div className="pm-auth-trust">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Encrypted session · Instant studio &amp; course access</span>
          </div>

          <div className="lg-foot">
            <span>{registering ? 'Already have an account?' : 'New to RAKVIH Digital?'}</span>
            <button type="button" className="pm-link" onClick={() => onChange(registering ? 'login' : 'register')}>
              {registering ? 'Sign in instead' : 'Create free account'}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
