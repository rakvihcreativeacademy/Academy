'use client';
import { createContext, useContext, type ReactNode } from 'react';
import { Eye } from 'lucide-react';

const Ctx = createContext(false);
/** true when the signed-in sub-admin has view-only access to the current section. */
export const useReadOnly = () => useContext(Ctx);

export function ReadOnlyProvider({ readOnly, children }: { readOnly: boolean; children: ReactNode }) {
  return (
    <Ctx.Provider value={readOnly}>
      {readOnly && <p className="adm-ro-banner" role="status"><Eye size={16} /> <b>View only.</b> You can look through this section, but you can&rsquo;t make changes. Ask the main admin for edit access.</p>}
      {children}
    </Ctx.Provider>
  );
}
