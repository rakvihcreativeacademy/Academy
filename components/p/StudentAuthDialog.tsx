'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import AuthForm from '@/components/AuthForm';

export type StudentAuthMode = 'login' | 'register';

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
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="pm-student-auth"
      aria-labelledby="student-auth-title"
      data-lenis-prevent
      onClose={event => {
        if (!event.currentTarget.open) onClose();
      }}
      onClick={event => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <button type="button" className="pm-student-auth-close" aria-label="Close" onClick={() => dialogRef.current?.close()}>
        <X size={20} />
      </button>
      <div className="pm-student-auth-layout">
        <img className="pm-student-auth-image" src={registering ? "/images/banners/neon-register.jpg" : "/images/banners/neon-login.jpg"} alt="" loading="lazy" decoding="async" />
        <div className="pm-student-auth-body lg-card">
          <h2 id="student-auth-title">{registering ? 'Create your account' : 'Sign in'}</h2>
          <AuthForm key={mode} registerMode={registering} next={next} onSuccess={() => dialogRef.current?.close()} />
          <div className="lg-foot">
            <span>{registering ? 'Already have an account?' : 'New to the student portal?'}</span>
            <button type="button" className="pm-link" onClick={() => onChange(registering ? 'login' : 'register')}>
              {registering ? 'Sign in' : 'Register'}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
