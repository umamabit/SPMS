'use client';

import { Building2, ChevronsUpDown, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import type { Society } from '@/lib/types';

/**
 * Planned feature (PRD Phase 3): managing several societies from one account.
 * Shows the current society; adding or switching societies is not implemented.
 */
export function SocietySwitcher() {
  const [name, setName] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<Society>('/settings').then((s) => setName(s.name)).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative mt-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex w-full items-center gap-2 rounded-md border border-white/15 px-2.5 py-1.5 text-left text-xs text-pine-100 hover:bg-white/5"
      >
        <Building2 className="h-3.5 w-3.5 shrink-0" />
        <span className="flex-1 truncate">{name ?? 'Society'}</span>
        <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
      </button>
      {open && (
        <div role="menu" className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-md bg-white text-sm text-slate-800 shadow-lg">
          <div className="flex items-center gap-2 px-3 py-2 font-medium">
            <Building2 className="h-4 w-4 text-pine" /> <span className="truncate">{name}</span>
          </div>
          <div className="border-t border-slate-100 px-3 py-2" title="Managing more than one society is planned and not available yet">
            <span role="menuitem" aria-disabled="true" className="flex items-center gap-2 text-slate-400">
              <Plus className="h-4 w-4" /> Add another society
              <span className="ml-auto rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">Soon</span>
            </span>
            <p className="mt-1 text-xs text-slate-500">Run several societies from one login in a later release.</p>
          </div>
        </div>
      )}
    </div>
  );
}
