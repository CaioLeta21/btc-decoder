'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { ByteSegment } from '@/lib/parse-raw';

interface ByteMapProps {
  segments: ByteSegment[];
  rawHex: string;
}

export default function ByteMap({ segments, rawHex }: ByteMapProps) {
  const t = useTranslations('advanced');
  const [activeSegment, setActiveSegment] = useState<ByteSegment | null>(null);

  return (
    <div className="w-full max-w-3xl mx-auto mt-4 space-y-4">
      <div className="bg-card border border-card-border rounded-xl p-5">
        <h3 className="text-sm font-semibold text-foreground mb-1">{t('title')}</h3>
        <p className="text-xs text-muted mb-4">{t('description')}</p>

        {/* Colored hex display */}
        <div className="bg-background/50 rounded-lg p-4 border border-card-border/30 font-mono text-xs leading-relaxed break-all select-text">
          {segments.map((seg, i) => (
            <span
              key={i}
              className="cursor-pointer rounded-sm transition-all hover:ring-2 hover:ring-white/30"
              style={{
                color: seg.color,
                backgroundColor: activeSegment === seg ? `${seg.color}22` : 'transparent',
                outline: activeSegment === seg ? `2px solid ${seg.color}44` : 'none',
              }}
              onMouseEnter={() => setActiveSegment(seg)}
              onClick={() => setActiveSegment(seg)}
            >
              {seg.rawHex}
            </span>
          ))}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-2 mt-3">
          {getUniqueLegendItems(segments).map((item) => (
            <div key={item.field} className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
              <span className="text-[10px] text-muted">{item.field}</span>
            </div>
          ))}
        </div>

        {/* Detail panel */}
        {activeSegment ? (
          <div
            className="mt-4 rounded-lg p-4 border space-y-2.5"
            style={{
              borderColor: `${activeSegment.color}44`,
              backgroundColor: `${activeSegment.color}08`,
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[10px] text-muted uppercase tracking-wider">{t('field')}</div>
                <div className="text-sm font-medium" style={{ color: activeSegment.color }}>
                  {activeSegment.label}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-muted uppercase tracking-wider">Bytes</div>
                <div className="text-xs font-mono text-muted">
                  {activeSegment.start}–{activeSegment.end} ({activeSegment.end - activeSegment.start} bytes)
                </div>
              </div>
            </div>

            <div>
              <div className="text-[10px] text-muted uppercase tracking-wider">{t('rawHex')}</div>
              <div className="font-mono text-xs text-foreground/80 break-all mt-0.5 bg-background/50 p-2 rounded">
                {activeSegment.rawHex}
              </div>
            </div>

            <div>
              <div className="text-[10px] text-muted uppercase tracking-wider">{t('decoded')}</div>
              <div className="text-sm text-foreground font-medium mt-0.5">
                {activeSegment.decoded}
              </div>
            </div>

            <div>
              <div className="text-[10px] text-muted uppercase tracking-wider">{t('explanation')}</div>
              <div className="text-xs text-foreground/70 leading-relaxed mt-0.5">
                {getFieldExplanation(activeSegment.field, activeSegment.label)}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-lg p-6 border border-card-border/30 text-center">
            <p className="text-xs text-muted">
              {t('description')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function getUniqueLegendItems(segments: ByteSegment[]): { field: string; color: string }[] {
  const seen = new Set<string>();
  const items: { field: string; color: string }[] = [];
  const fieldLabels: Record<string, string> = {
    version: 'Version',
    marker: 'SegWit Marker',
    flag: 'SegWit Flag',
    count: 'Count',
    prevTxid: 'Prev TXID',
    prevIndex: 'Prev Index',
    scriptLen: 'Script Length',
    script: 'Script',
    sequence: 'Sequence',
    value: 'Value',
    locktime: 'Locktime',
    witness: 'Witness',
    witnessCount: 'Witness Count',
  };

  for (const seg of segments) {
    if (!seen.has(seg.field)) {
      seen.add(seg.field);
      items.push({ field: fieldLabels[seg.field] || seg.field, color: seg.color });
    }
  }
  return items;
}

function getFieldExplanation(field: string, label: string): string {
  const explanations: Record<string, string> = {
    version: 'The transaction format version. Version 1 is original Bitcoin, version 2 adds support for BIP 68 (relative locktime) and BIP 125 (RBF). Stored as a 4-byte little-endian integer.',
    marker: 'The SegWit marker byte (0x00) signals that this transaction uses the Segregated Witness format. Without this byte, parsers treat it as a legacy transaction.',
    flag: 'The SegWit flag byte (usually 0x01) confirms the SegWit format. Together with the marker, it tells nodes to expect witness data after the outputs.',
    count: 'A variable-length integer (VarInt) encoding the count. Values 0-252 use 1 byte, 253-65535 use 3 bytes (0xFD prefix), and larger values use 5 or 9 bytes.',
    prevTxid: 'The hash (TXID) of the transaction that created the output being spent. Stored as 32 bytes in reversed byte order (little-endian). This links the UTXO chain.',
    prevIndex: 'The index of the specific output within the previous transaction (0 = first output, 1 = second, etc.). Stored as a 4-byte little-endian integer.',
    scriptLen: 'A VarInt specifying how many bytes the following script data occupies. This tells parsers exactly where the script ends.',
    script: 'The script data — either a ScriptSig (in inputs, providing the proof to spend) or a ScriptPubKey (in outputs, defining the spending conditions). The type of script determines the address format.',
    sequence: 'A 4-byte field per input. Originally meant for transaction replacement. Now: 0xFFFFFFFF disables both RBF and relative locktime; 0xFFFFFFFE enables locktime but not RBF; lower values signal RBF.',
    value: 'The amount in satoshis (1 BTC = 100,000,000 sats). Stored as an 8-byte little-endian integer. The sum of output values must be less than or equal to the sum of input values.',
    locktime: 'A 4-byte field defining the earliest point this transaction can be mined. If < 500,000,000 it\'s a block height; if >= 500,000,000 it\'s a Unix timestamp. Value 0 means no restriction.',
    witness: 'Segregated Witness data — signatures and public keys separated from the main transaction body. This separation fixes transaction malleability and reduces the effective fee cost.',
    witnessCount: 'The number of witness data items for this input. Typically 2 for P2WPKH (signature + pubkey) or more for multisig/complex scripts.',
  };

  return explanations[field] || `This is the ${label} field of the transaction.`;
}
