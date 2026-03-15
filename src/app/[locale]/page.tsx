'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import TransactionInput from '@/components/TransactionInput';
import TransactionView from '@/components/TransactionView';
import ByteMap from '@/components/ByteMap';
import { parseMempoolTx, type DecodedTx, type MempoolTx } from '@/lib/types';
import { parseRawTransaction, type ByteSegment } from '@/lib/parse-raw';

export default function Home() {
  const t = useTranslations('input');
  const m = useTranslations('modes');
  const [isLoading, setIsLoading] = useState(false);
  const [decodedTx, setDecodedTx] = useState<DecodedTx | null>(null);
  const [byteSegments, setByteSegments] = useState<ByteSegment[] | null>(null);
  const [rawHex, setRawHex] = useState<string>('');
  const [error, setError] = useState('');
  const [mode, setMode] = useState<'standard' | 'advanced'>('standard');

  const handleDecode = async (input: string, type: 'txid' | 'raw') => {
    setIsLoading(true);
    setDecodedTx(null);
    setByteSegments(null);
    setRawHex('');
    setError('');

    try {
      if (type === 'txid') {
        // Fetch transaction data from mempool.space
        const res = await fetch(`https://mempool.space/api/tx/${input}`);
        if (!res.ok) {
          setError(t('errorFetch'));
          return;
        }
        const data: MempoolTx = await res.json();
        const decoded = parseMempoolTx(data);
        setDecodedTx(decoded);

        // Also fetch raw hex for Advanced mode
        try {
          const hexRes = await fetch(`https://mempool.space/api/tx/${input}/hex`);
          if (hexRes.ok) {
            const hex = await hexRes.text();
            setRawHex(hex);
            const parsed = parseRawTransaction(hex);
            setByteSegments(parsed.segments);
          }
        } catch {
          // Raw hex fetch is optional — Advanced mode just won't be available
        }
      } else {
        // Raw hex decoding
        try {
          const parsed = parseRawTransaction(input);
          setRawHex(input);
          setByteSegments(parsed.segments);

          // Build a minimal DecodedTx from raw parsing
          const totalOutputValue = parsed.outputs.reduce((sum, o) => sum + o.value, 0);
          const isRbf = parsed.inputs.some(i => i.sequence < 0xfffffffe);

          setDecodedTx({
            txid: '(decoded from raw hex)',
            version: parsed.version,
            locktime: parsed.locktime,
            size: input.length / 2,
            virtualSize: Math.ceil((input.length / 2) * (parsed.isSegwit ? 0.75 : 1)),
            weight: input.length / 2 * (parsed.isSegwit ? 3 : 4),
            fee: 0, // Can't calculate without input values
            feeRate: 0,
            isSegwit: parsed.isSegwit,
            isRbf,
            confirmed: false,
            totalInputValue: 0,
            totalOutputValue,
            inputs: parsed.inputs.map((inp, i) => ({
              index: i,
              prevTxid: inp.prevTxid,
              prevIndex: inp.prevIndex,
              value: 0,
              scriptType: inp.scriptSig ? 'Legacy' : 'SegWit',
              sequence: inp.sequence,
              isCoinbase: inp.prevTxid === '0'.repeat(64),
              hasWitness: parsed.isSegwit,
            })),
            outputs: parsed.outputs.map((out, i) => ({
              index: i,
              value: out.value,
              scriptType: identifyScriptFromHex(out.scriptPubKey),
              isOpReturn: out.scriptPubKey.startsWith('6a'),
            })),
          });

          // Auto-switch to advanced mode for raw hex (it's the most interesting view)
          setMode('advanced');
        } catch {
          setError(t('errorInvalid'));
        }
      }
    } catch {
      setError(t('errorFetch'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 flex flex-col items-center px-4 py-12">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-dim border border-accent/20 text-accent text-xs font-medium mb-4">
            Open Source
          </div>
        </div>
        <TransactionInput onDecode={handleDecode} isLoading={isLoading} />

        {error && !isLoading && (
          <div className="w-full max-w-3xl mx-auto mt-6 p-4 bg-error/10 border border-error/20 rounded-xl text-error text-sm text-center">
            {error}
          </div>
        )}

        {decodedTx && (
          <>
            {/* Mode toggle */}
            <div className="w-full max-w-3xl mx-auto mt-8 flex justify-end">
              <div className="flex items-center gap-1 bg-card border border-card-border rounded-lg p-0.5">
                <button
                  onClick={() => setMode('standard')}
                  className={`px-4 py-1.5 rounded-md text-xs font-medium transition-all ${
                    mode === 'standard'
                      ? 'bg-accent text-black'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  {m('standard')}
                </button>
                <button
                  onClick={() => setMode('advanced')}
                  disabled={!byteSegments}
                  className={`px-4 py-1.5 rounded-md text-xs font-medium transition-all ${
                    mode === 'advanced'
                      ? 'bg-accent text-black'
                      : 'text-muted hover:text-foreground'
                  } ${!byteSegments ? 'opacity-30 cursor-not-allowed' : ''}`}
                >
                  {m('advanced')}
                </button>
              </div>
            </div>

            <TransactionView tx={decodedTx} />

            {mode === 'advanced' && byteSegments && (
              <ByteMap segments={byteSegments} rawHex={rawHex} />
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

function identifyScriptFromHex(hex: string): string {
  if (hex.startsWith('76a914') && hex.endsWith('88ac')) return 'P2PKH';
  if (hex.startsWith('a914') && hex.endsWith('87')) return 'P2SH';
  if (hex.startsWith('0014') && hex.length === 44) return 'P2WPKH';
  if (hex.startsWith('0020') && hex.length === 68) return 'P2WSH';
  if (hex.startsWith('5120') && hex.length === 68) return 'P2TR';
  if (hex.startsWith('6a')) return 'OP_RETURN';
  return 'Unknown';
}
