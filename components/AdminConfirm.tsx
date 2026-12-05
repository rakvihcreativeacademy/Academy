'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import styles from './AdminConfirm.module.css';

export type AdminConfirmOptions = {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
};

type ConfirmFn = (options: AdminConfirmOptions) => Promise<boolean>;

const AdminConfirmContext = createContext<ConfirmFn | null>(null);

export function AdminConfirmProvider({ children }: { children: React.ReactNode }) {
  const [req, setReq] = useState<AdminConfirmOptions | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const close = useCallback((result: boolean) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setReq(null);
    resolve?.(result);
  }, []);

  const confirmAction = useCallback<ConfirmFn>(options => {
    return new Promise<boolean>(resolve => {
      resolverRef.current?.(false);
      resolverRef.current = resolve;
      setReq(options);
    });
  }, []);

  useEffect(() => {
    if (!req) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [req, close]);

  const isDanger = (req?.tone ?? 'danger') === 'danger';

  return (
    <AdminConfirmContext.Provider value={confirmAction}>
      {children}
      {req && (
        <div
          className={styles.backdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="adm-confirm-title"
          aria-describedby="adm-confirm-desc"
          onClick={e => {
            if (e.target === e.currentTarget) close(false);
          }}
        >
          <div className={`${styles.dialog} ${isDanger ? styles.dialogDanger : ''}`}>
            <div className={styles.head}>
              <span className={`${styles.icon} ${isDanger ? styles.iconDanger : styles.iconPrimary}`} aria-hidden="true">
                {isDanger ? <AlertTriangle size={21} /> : <CheckCircle2 size={21} />}
              </span>
              <div className={styles.copy}>
                <h3 id="adm-confirm-title">
                  {req.title || (isDanger ? 'Are you sure?' : 'Confirm changes')}
                </h3>
                <p id="adm-confirm-desc">{req.message}</p>
              </div>
            </div>
            <div className={styles.actions}>
              <button type="button" className={styles.cancelBtn} onClick={() => close(false)}>
                {req.cancelLabel || 'Cancel'}
              </button>
              <button
                type="button"
                autoFocus
                className={`${styles.confirmBtn} ${isDanger ? styles.confirmDanger : styles.confirmPrimary}`}
                onClick={() => close(true)}
              >
                {req.confirmLabel || (isDanger ? 'Yes, Delete' : 'Yes, Confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminConfirmContext.Provider>
  );
}

/**
 * Returns an async confirmation modal matching the Admin Panel neon theme.
 * Safely falls back to window.confirm if ever rendered outside AdminConfirmProvider.
 */
export function useAdminConfirm(): ConfirmFn {
  const ctx = useContext(AdminConfirmContext);
  return useCallback<ConfirmFn>(
    options => {
      if (ctx) return ctx(options);
      return Promise.resolve(window.confirm(options.message));
    },
    [ctx],
  );
}
