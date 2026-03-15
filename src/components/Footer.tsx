'use client';

import { useTranslations } from 'next-intl';

export default function Footer() {
  const t = useTranslations('footer');

  return (
    <footer className="border-t border-card-border mt-auto">
      <div className="max-w-5xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
        <div className="flex items-center gap-1">
          <span>{t('madeBy')}</span>
          <a
            href="https://x.com/caaborges"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:text-accent/80"
          >
            Caio Leta
          </a>
        </div>
        <div>{t('educational')}</div>
        <div className="flex items-center gap-1">
          <span>{t('poweredBy')}</span>
          <a
            href="https://mempool.space"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent hover:text-accent/80"
          >
            mempool.space
          </a>
        </div>
      </div>
    </footer>
  );
}
