'use client';

import { useState, useRef, useEffect } from 'react';

interface ExplainTooltipProps {
  text: string;
  children: React.ReactNode;
}

export default function ExplainTooltip({ text, children }: ExplainTooltipProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div className="relative inline-flex items-center gap-1" ref={ref}>
      {children}
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-card-border text-muted text-[10px] font-bold hover:bg-accent hover:text-black transition-colors shrink-0"
        aria-label="Explain"
      >
        ?
      </button>
      {open && (
        <div className="absolute z-50 bottom-full left-0 mb-2 w-72 p-3 rounded-lg bg-[#1a1a2e] border border-card-border shadow-xl text-xs text-foreground/90 leading-relaxed">
          {text}
          <div className="absolute top-full left-4 w-2 h-2 bg-[#1a1a2e] border-r border-b border-card-border transform rotate-45 -translate-y-1" />
        </div>
      )}
    </div>
  );
}
