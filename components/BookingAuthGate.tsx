'use client';

import { LockKeyhole, LogIn, UserPlus } from 'lucide-react';
import styles from './BookingAuthGate.module.css';

function openAuthModal(mode: 'login' | 'register') {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('rk:open-auth', { detail: mode }));
  }
}

export default function BookingAuthGate({
  heading = 'Sign in to continue',
  description = 'Please log in or create a free account before registering for a course or booking the Podcast Studio.',
}: {
  heading?: string;
  description?: string;
}) {
  return (
    <div className={styles.card}>
      <span className={styles.icon} aria-hidden="true">
        <LockKeyhole size={24} />
      </span>
      <span className={styles.badge}>Login required</span>
      <h3>{heading}</h3>
      <p>{description}</p>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={() => openAuthModal('login')}>
          <LogIn size={16} /> Log in
        </button>
        <button type="button" className={styles.secondary} onClick={() => openAuthModal('register')}>
          <UserPlus size={16} /> Create account
        </button>
      </div>
    </div>
  );
}
