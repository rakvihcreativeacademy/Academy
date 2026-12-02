'use client';
import type { ReactNode } from 'react';

/** Opens the site's login / register popup (listened to in Masthead). */
export default function OpenAuthButton({ mode = 'login', className, children }: { mode?: 'login' | 'register'; className?: string; children: ReactNode }) {
  return <button type="button" className={className} onClick={() => window.dispatchEvent(new CustomEvent('rk:open-auth', { detail: mode }))}>{children}</button>;
}
