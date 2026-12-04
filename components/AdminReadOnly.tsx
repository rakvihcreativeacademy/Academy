'use client';
import { createContext, useContext, type ReactNode } from 'react';

const Ctx = createContext(false);
/** true when the signed-in sub-admin has view-only access to the current section. */
export const useReadOnly = () => useContext(Ctx);

export function ReadOnlyProvider({ readOnly, children }: { readOnly: boolean; children: ReactNode }) {
  return <Ctx.Provider value={readOnly}>{children}</Ctx.Provider>;
}
