'use client';

import { useState } from 'react';
import { useLocale } from 'next-intl';
import { decodeAddress, type AddressPart } from '@/lib/address-decoder';

interface AddressBreakdownProps {
  address: string;
}

const labels = {
  en: {
    open: 'Decode this address',
    close: 'Hide address breakdown',
    hint: 'Hover or tap a colored section to learn what it means',
  },
  pt: {
    open: 'Decodificar este endereço',
    close: 'Esconder decomposição',
    hint: 'Passe o mouse ou toque numa seção colorida para entender o que significa',
  },
};

export default function AddressBreakdown({ address }: AddressBreakdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activePart, setActivePart] = useState<AddressPart | null>(null);
  const locale = useLocale() as 'en' | 'pt';
  const l = labels[locale] || labels.en;
  const breakdown = decodeAddress(address, locale);

  if (!breakdown) return null;

  return (
    <div className="mt-2">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
          isOpen
            ? 'bg-accent/15 text-accent border border-accent/30'
            : 'bg-accent/10 text-accent border border-accent/20 hover:bg-accent/20'
        }`}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {isOpen ? (
            <polyline points="18 15 12 9 6 15" />
          ) : (
            <>
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </>
          )}
        </svg>
        {isOpen ? l.close : l.open}
      </button>

      {isOpen && (
        <div className="mt-2 bg-background/50 rounded-lg p-3 border border-card-border/30 space-y-3">
          {/* Format badge */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-accent/10 text-accent border border-accent/20">
              {breakdown.format}
            </span>
            <span className="text-[10px] text-muted">{breakdown.formatDescription}</span>
            <span className="text-[10px] text-muted">· {breakdown.network}</span>
          </div>

          {/* Colored address */}
          <div className="font-mono text-sm break-all leading-relaxed">
            {breakdown.parts.map((part, i) => (
              <span
                key={i}
                className="cursor-pointer rounded-sm transition-all hover:ring-2 hover:ring-white/20"
                style={{
                  color: part.color,
                  backgroundColor: activePart === part ? `${part.color}18` : 'transparent',
                }}
                onMouseEnter={() => setActivePart(part)}
                onClick={() => setActivePart(part)}
              >
                {part.text}
              </span>
            ))}
          </div>

          {/* Part detail */}
          {activePart ? (
            <div
              className="rounded-lg p-3 border space-y-1.5"
              style={{
                borderColor: `${activePart.color}33`,
                backgroundColor: `${activePart.color}08`,
              }}
            >
              <div className="text-xs font-medium" style={{ color: activePart.color }}>
                {activePart.label}
              </div>
              <div className="text-xs text-foreground/75 leading-relaxed">
                {activePart.explanation}
              </div>
            </div>
          ) : (
            <div className="rounded-lg p-3 border border-card-border/20 text-center">
              <p className="text-[10px] text-muted">{l.hint}</p>
            </div>
          )}

          {/* Full explanation */}
          <div className="text-xs text-muted leading-relaxed border-t border-card-border/30 pt-2">
            {breakdown.fullExplanation}
          </div>
        </div>
      )}
    </div>
  );
}
