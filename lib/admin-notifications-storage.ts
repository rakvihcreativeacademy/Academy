'use client';

const EVENT_NAME = 'rk-admin-notif-updated';

function storageKey(email: string) {
  return `rk_admin_notif_read_v1_${(email || 'admin').toLowerCase()}`;
}

type StoredState = {
  readIds: string[];
  markAllBefore: number;
};

function loadState(email: string): StoredState {
  if (typeof window === 'undefined') return { readIds: [], markAllBefore: 0 };
  try {
    const raw = window.localStorage.getItem(storageKey(email));
    if (!raw) return { readIds: [], markAllBefore: 0 };
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    return {
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds.filter(x => typeof x === 'string') : [],
      markAllBefore: typeof parsed.markAllBefore === 'number' ? parsed.markAllBefore : 0,
    };
  } catch {
    return { readIds: [], markAllBefore: 0 };
  }
}

function saveState(email: string, state: StoredState) {
  if (typeof window === 'undefined') return;
  try {
    // Keep stored readIds bounded
    const trimmed: StoredState = {
      readIds: state.readIds.slice(-300),
      markAllBefore: state.markAllBefore,
    };
    window.localStorage.setItem(storageKey(email), JSON.stringify(trimmed));
    window.dispatchEvent(new CustomEvent(EVENT_NAME));
  } catch {
    // Ignore storage quota errors
  }
}

export function isNotificationRead(email: string, id: string, createdAt: string): boolean {
  const s = loadState(email);
  if (s.readIds.includes(id)) return true;
  if (s.markAllBefore > 0 && new Date(createdAt).getTime() <= s.markAllBefore) return true;
  return false;
}

export function markNotificationRead(email: string, id: string) {
  const s = loadState(email);
  if (!s.readIds.includes(id)) {
    s.readIds.push(id);
    saveState(email, s);
  }
}

export function markAllNotificationsRead(email: string, ids: string[]) {
  const s = loadState(email);
  const set = new Set([...s.readIds, ...ids]);
  saveState(email, {
    readIds: Array.from(set),
    markAllBefore: Date.now(),
  });
}

export function onNotificationsReadChange(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => listener();
  window.addEventListener(EVENT_NAME, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(EVENT_NAME, handler);
    window.removeEventListener('storage', handler);
  };
}
