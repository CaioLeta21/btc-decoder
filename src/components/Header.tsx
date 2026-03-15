'use client';

import { useTranslations, useLocale } from 'next-intl';
import { useRouter, usePathname } from 'next/navigation';

export default function Header() {
  const t = useTranslations('header');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const switchLocale = (newLocale: string) => {
    const newPath = pathname.replace(`/${locale}`, `/${newLocale}`);
    router.push(newPath);
  };

  return (
    <header className="border-b border-card-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center font-mono font-bold text-black text-sm">
            B
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-foreground">
              {t('title')}
            </h1>
            <p className="text-xs text-muted hidden sm:block">
              {t('subtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-card border border-card-border rounded-lg p-0.5">
          <button
            onClick={() => switchLocale('en')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              locale === 'en'
                ? 'bg-accent text-black'
                : 'text-muted hover:text-foreground'
            }`}
          >
            EN
          </button>
          <button
            onClick={() => switchLocale('pt')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              locale === 'pt'
                ? 'bg-accent text-black'
                : 'text-muted hover:text-foreground'
            }`}
          >
            PT
          </button>
        </div>
      </div>
    </header>
  );
}
