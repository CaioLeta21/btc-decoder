'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

// Example transactions with visible addresses for each type
const EXAMPLES = {
  segwit: '7c609ea561a38a514d571a28a47876a161e3d8711d34eb4c840c915c10920de4',
  legacy: '3a1b9e330d32fef1ee42f8e86420d2be978bbe0dc5862f17da9027cf9e11f8c4',
  taproot: '33e794d097969002ee05d336686fc03c9e15a597c1b9827669460fac98799036',
};

interface TransactionInputProps {
  onDecode: (input: string, type: 'txid' | 'raw') => void;
  isLoading: boolean;
}

export default function TransactionInput({ onDecode, isLoading }: TransactionInputProps) {
  const t = useTranslations('input');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  const detectType = (input: string): 'txid' | 'raw' | null => {
    const cleaned = input.trim().toLowerCase();
    if (!/^[0-9a-f]+$/.test(cleaned)) return null;
    if (cleaned.length === 64) return 'txid';
    if (cleaned.length > 64) return 'raw';
    return null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = value.trim();

    if (!cleaned) {
      setError(t('errorEmpty'));
      return;
    }

    const type = detectType(cleaned);
    if (!type) {
      setError(t('errorInvalid'));
      return;
    }

    setError('');
    onDecode(cleaned, type);
  };

  const handleExample = (txid: string) => {
    setValue(txid);
    setError('');
    onDecode(txid, 'txid');
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="relative">
          <textarea
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError('');
            }}
            placeholder={t('placeholder')}
            rows={3}
            className="w-full bg-card border border-card-border rounded-xl px-4 py-3 text-sm font-mono text-foreground placeholder:text-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/50 resize-none"
            spellCheck={false}
            autoComplete="off"
          />
        </div>

        {error && (
          <p className="text-error text-xs px-1">{error}</p>
        )}

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <button
            type="submit"
            disabled={isLoading}
            className="px-6 py-2.5 bg-accent text-black font-semibold text-sm rounded-lg hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                {t('detecting')}
              </span>
            ) : (
              t('decode')
            )}
          </button>

          <div className="flex items-center gap-2 text-xs text-muted flex-wrap">
            <span>{t('or')}</span>
            <button
              type="button"
              onClick={() => handleExample(EXAMPLES.segwit)}
              className="text-accent hover:text-accent/80 underline underline-offset-2"
            >
              {t('exampleSegwit')}
            </button>
            <button
              type="button"
              onClick={() => handleExample(EXAMPLES.legacy)}
              className="text-accent hover:text-accent/80 underline underline-offset-2"
            >
              {t('exampleLegacy')}
            </button>
            <button
              type="button"
              onClick={() => handleExample(EXAMPLES.taproot)}
              className="text-accent hover:text-accent/80 underline underline-offset-2"
            >
              {t('exampleTaproot')}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
