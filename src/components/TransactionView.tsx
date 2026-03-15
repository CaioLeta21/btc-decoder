'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { DecodedTx } from '@/lib/types';
import ExplainTooltip from './ExplainTooltip';
import AddressBreakdown from './AddressBreakdown';

function formatBtc(sats: number): string {
  return (sats / 100_000_000).toFixed(8) + ' BTC';
}

function formatSats(sats: number): string {
  return sats.toLocaleString() + ' sats';
}

function shortenTxid(txid: string): string {
  return txid.slice(0, 8) + '...' + txid.slice(-8);
}

function shortenAddress(addr: string): string {
  if (addr.length <= 20) return addr;
  return addr.slice(0, 10) + '...' + addr.slice(-8);
}

function formatTimestamp(ts: number): string {
  return new Date(ts * 1000).toLocaleString();
}

interface TransactionViewProps {
  tx: DecodedTx;
}

export default function TransactionView({ tx }: TransactionViewProps) {
  const t = useTranslations('tx');
  const e = useTranslations('explain');
  const m = useTranslations('modes');
  const [activeTab, setActiveTab] = useState<'summary' | 'inputs' | 'outputs' | 'metadata'>('summary');

  const tabs = [
    { key: 'summary' as const, label: t('summary') },
    { key: 'inputs' as const, label: `${t('inputs')} (${tx.inputs.length})` },
    { key: 'outputs' as const, label: `${t('outputs')} (${tx.outputs.length})` },
    { key: 'metadata' as const, label: t('metadata') },
  ];

  return (
    <div className="w-full max-w-3xl mx-auto mt-8 space-y-4">
      {/* TXID header */}
      <div className="bg-card border border-card-border rounded-xl p-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className={`inline-block w-2 h-2 rounded-full ${tx.confirmed ? 'bg-success' : 'bg-accent animate-pulse'}`} />
            <span className="text-xs text-muted">
              {tx.confirmed ? t('confirmed') : t('unconfirmed')}
              {tx.blockHeight && ` · Block #${tx.blockHeight.toLocaleString()}`}
            </span>
          </div>
          <span className="font-mono text-xs text-muted break-all">{tx.txid}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-card border border-card-border rounded-xl p-1 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 min-w-fit px-4 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
              activeTab === tab.key
                ? 'bg-accent text-black'
                : 'text-muted hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        {activeTab === 'summary' && <SummaryTab tx={tx} t={t} e={e} />}
        {activeTab === 'inputs' && <InputsTab tx={tx} t={t} e={e} />}
        {activeTab === 'outputs' && <OutputsTab tx={tx} t={t} e={e} />}
        {activeTab === 'metadata' && <MetadataTab tx={tx} t={t} e={e} />}
      </div>
    </div>
  );
}

// ─── Summary Tab ──────────────────────────────────────────────────────
function SummaryTab({ tx, t, e }: { tx: DecodedTx; t: ReturnType<typeof useTranslations>; e: ReturnType<typeof useTranslations> }) {
  const rows = [
    {
      label: t('totalValue'),
      value: (
        <div>
          <span className="text-foreground font-medium">{formatBtc(tx.totalOutputValue)}</span>
          <span className="text-muted ml-2 text-xs">({formatSats(tx.totalOutputValue)})</span>
        </div>
      ),
    },
    {
      label: <ExplainTooltip text={e('fee')}><span>{t('fee')}</span></ExplainTooltip>,
      value: (
        <div>
          <span className="text-foreground font-medium">{formatSats(tx.fee)}</span>
          <span className="text-muted ml-2 text-xs">({formatBtc(tx.fee)})</span>
        </div>
      ),
    },
    {
      label: <ExplainTooltip text={e('feeRate')}><span>{t('feeRate')}</span></ExplainTooltip>,
      value: <span className="text-foreground font-medium">{tx.feeRate} {t('satsvB')}</span>,
    },
    {
      label: <ExplainTooltip text={e('size')}><span>{t('size')}</span></ExplainTooltip>,
      value: <span className="text-foreground font-medium">{tx.size} {t('bytes')}</span>,
    },
    {
      label: <ExplainTooltip text={e('virtualSize')}><span>{t('virtualSize')}</span></ExplainTooltip>,
      value: <span className="text-foreground font-medium">{tx.virtualSize} {t('vbytes')}</span>,
    },
    {
      label: <ExplainTooltip text={e('weight')}><span>{t('weight')}</span></ExplainTooltip>,
      value: <span className="text-foreground font-medium">{tx.weight} {t('wu')}</span>,
    },
    {
      label: <ExplainTooltip text={e('segwit')}><span>{t('segwit')}</span></ExplainTooltip>,
      value: (
        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium ${tx.isSegwit ? 'bg-success/10 text-success' : 'bg-card-border text-muted'}`}>
          {tx.isSegwit ? t('yes') : t('no')}
        </span>
      ),
    },
    {
      label: <ExplainTooltip text={e('rbf')}><span>{t('rbf')}</span></ExplainTooltip>,
      value: (
        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium ${tx.isRbf ? 'bg-accent/10 text-accent' : 'bg-card-border text-muted'}`}>
          {tx.isRbf ? t('signaled') : t('notSignaled')}
        </span>
      ),
    },
  ];

  if (tx.blockTime) {
    rows.push({
      label: t('date'),
      value: <span className="text-foreground font-medium">{formatTimestamp(tx.blockTime)}</span>,
    });
  }

  return (
    <div className="space-y-3">
      {rows.map((row, i) => (
        <div key={i} className="flex items-start justify-between gap-4 py-2 border-b border-card-border/50 last:border-0">
          <div className="text-sm text-muted shrink-0">{row.label}</div>
          <div className="text-sm text-right">{row.value}</div>
        </div>
      ))}
    </div>
  );
}

// ─── Inputs Tab ───────────────────────────────────────────────────────
function InputsTab({ tx, t, e }: { tx: DecodedTx; t: ReturnType<typeof useTranslations>; e: ReturnType<typeof useTranslations> }) {
  return (
    <div className="space-y-4">
      <p className="text-xs text-muted leading-relaxed pb-2 border-b border-card-border/50">
        {e('input')}
      </p>
      {tx.inputs.map((input) => (
        <div key={input.index} className="bg-background/50 rounded-lg p-4 space-y-2 border border-card-border/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-muted">#{input.index}</span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${scriptTypeColor(input.scriptType)}`}>
              {input.scriptType}
            </span>
          </div>

          {input.isCoinbase ? (
            <div className="text-sm text-accent font-medium">Coinbase (new coins)</div>
          ) : (
            <>
              <div className="space-y-1">
                <div className="text-xs text-muted">{t('from')}</div>
                <div className="font-mono text-sm text-foreground break-all">
                  {input.address || t('unknown')}
                </div>
                {input.address && <AddressBreakdown address={input.address} />}
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted">{t('value')}</div>
                  <div className="text-sm font-medium text-foreground">{formatBtc(input.value)}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted">
                    <ExplainTooltip text={e('sequence')}><span>{t('sequence')}</span></ExplainTooltip>
                  </div>
                  <div className="font-mono text-xs text-muted">0x{input.sequence.toString(16).toUpperCase()}</div>
                </div>
              </div>
              <div className="text-[10px] text-muted font-mono">
                {shortenTxid(input.prevTxid)}:{input.prevIndex}
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Outputs Tab ──────────────────────────────────────────────────────
function OutputsTab({ tx, t, e }: { tx: DecodedTx; t: ReturnType<typeof useTranslations>; e: ReturnType<typeof useTranslations> }) {
  return (
    <div className="space-y-4">
      <p className="text-xs text-muted leading-relaxed pb-2 border-b border-card-border/50">
        {e('output')}
      </p>
      {tx.outputs.map((output) => (
        <div key={output.index} className="bg-background/50 rounded-lg p-4 space-y-2 border border-card-border/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-muted">#{output.index}</span>
            <ExplainTooltip text={e(output.scriptType as any) || e('script')}>
              <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${scriptTypeColor(output.scriptType)}`}>
                {output.scriptType}
              </span>
            </ExplainTooltip>
          </div>

          {output.isOpReturn ? (
            <div className="space-y-1">
              <div className="text-xs text-muted">OP_RETURN Data</div>
              <div className="font-mono text-xs text-foreground/70 break-all bg-card p-2 rounded">
                {output.opReturnData}
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <div className="text-xs text-muted">{t('to')}</div>
                <div className="font-mono text-sm text-foreground break-all">
                  {output.address || t('unknown')}
                </div>
                {output.address && <AddressBreakdown address={output.address} />}
              </div>
              <div>
                <div className="text-xs text-muted">{t('value')}</div>
                <div className="text-sm font-medium text-foreground">
                  {formatBtc(output.value)}
                  <span className="text-muted ml-2 text-xs">({formatSats(output.value)})</span>
                </div>
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Metadata Tab ─────────────────────────────────────────────────────
function MetadataTab({ tx, t, e }: { tx: DecodedTx; t: ReturnType<typeof useTranslations>; e: ReturnType<typeof useTranslations> }) {
  const rows = [
    {
      label: <ExplainTooltip text={e('version')}><span>{t('version')}</span></ExplainTooltip>,
      value: <span className="font-mono">{tx.version}</span>,
    },
    {
      label: <ExplainTooltip text={e('locktime')}><span>{t('locktime')}</span></ExplainTooltip>,
      value: (
        <div>
          <span className="font-mono">{tx.locktime}</span>
          {tx.locktime === 0 && <span className="text-muted ml-2 text-xs">(no restriction)</span>}
          {tx.locktime > 0 && tx.locktime < 500_000_000 && <span className="text-muted ml-2 text-xs">(block height)</span>}
          {tx.locktime >= 500_000_000 && <span className="text-muted ml-2 text-xs">(unix timestamp)</span>}
        </div>
      ),
    },
    {
      label: t('inputCount'),
      value: <span className="font-mono">{tx.inputs.length}</span>,
    },
    {
      label: t('outputCount'),
      value: <span className="font-mono">{tx.outputs.length}</span>,
    },
    {
      label: <ExplainTooltip text={e('segwit')}><span>{t('segwit')}</span></ExplainTooltip>,
      value: (
        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium ${tx.isSegwit ? 'bg-success/10 text-success' : 'bg-card-border text-muted'}`}>
          {tx.isSegwit ? t('yes') : t('no')}
        </span>
      ),
    },
    {
      label: <ExplainTooltip text={e('rbf')}><span>{t('rbf')}</span></ExplainTooltip>,
      value: (
        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium ${tx.isRbf ? 'bg-accent/10 text-accent' : 'bg-card-border text-muted'}`}>
          {tx.isRbf ? t('signaled') : t('notSignaled')}
        </span>
      ),
    },
  ];

  // Show script types used
  const inputScriptTypes = [...new Set(tx.inputs.map(i => i.scriptType))];
  const outputScriptTypes = [...new Set(tx.outputs.map(o => o.scriptType))];

  return (
    <div className="space-y-3">
      {rows.map((row, i) => (
        <div key={i} className="flex items-start justify-between gap-4 py-2 border-b border-card-border/50 last:border-0">
          <div className="text-sm text-muted shrink-0">{row.label}</div>
          <div className="text-sm text-right text-foreground">{row.value}</div>
        </div>
      ))}

      <div className="pt-3 border-t border-card-border/50">
        <div className="text-xs text-muted mb-2">Script types used:</div>
        <div className="flex flex-wrap gap-2">
          {[...new Set([...inputScriptTypes, ...outputScriptTypes])].map((type) => (
            <ExplainTooltip key={type} text={e(type as any) || e('script')}>
              <span className={`px-2 py-1 rounded text-[10px] font-medium ${scriptTypeColor(type)}`}>
                {type}
              </span>
            </ExplainTooltip>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────
function scriptTypeColor(type: string): string {
  switch (type) {
    case 'P2TR': return 'bg-purple-500/10 text-purple-400 border border-purple-500/20';
    case 'P2WPKH': return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
    case 'P2WSH': return 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20';
    case 'P2SH': return 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20';
    case 'P2PKH': return 'bg-orange-500/10 text-orange-400 border border-orange-500/20';
    case 'OP_RETURN': return 'bg-red-500/10 text-red-400 border border-red-500/20';
    default: return 'bg-card-border text-muted';
  }
}
