'use client';
// Form Guard, page side (canon-form-guard-standard). A hidden honeypot field people never see, the time the form rendered, the page
// and any utm tags. The server refuses a filled honeypot or a submit faster than a person could fill the form.
import { useState } from 'react';

export function useFormGuard() {
  const [fgTs] = useState(() => Date.now());
  const [fgHp, setFgHp] = useState('');
  const guardFields = () => {
    const utm: Record<string, string> = {};
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref']) { const v = p.get(k); if (v) utm[k] = v; }
    }
    return { fg_hp: fgHp, fg_ts: fgTs, page: typeof window !== 'undefined' ? window.location.pathname : undefined, utm };
  };
  return { fgHp, setFgHp, guardFields };
}

// Off-screen, not display:none (some bots skip hidden inputs); out of the tab order and ignored by password managers.
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', top: 'auto', width: 1, height: 1, overflow: 'hidden' }}>
      <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} /></label>
    </div>
  );
}
