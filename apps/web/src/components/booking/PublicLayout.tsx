import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useLang } from '@/lib/lang';
import { usePublicSettings } from '@/lib/public-api';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

/** True once the page has moved down from the very top. */
function useScrolled() {
  const [scrolled, setScrolled] = useState(() => window.scrollY > 8);
  useEffect(() => {
    const check = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, []);
  return scrolled;
}

/**
 * Header (business name → home, EN | BM) and a phone-width column. With `over`, the header floats on
 * whatever the page starts with: clear at the top, in that text color, and frosted glass once
 * scrolled. The page then has to leave room for it (5rem).
 */
export function PublicLayout({
  children,
  wide = false,
  over,
}: {
  children: ReactNode;
  wide?: boolean;
  over?: string;
}) {
  const { t } = useTranslation();
  const lang = useLang();
  const settings = usePublicSettings();
  const name = settings.data?.businessName ?? t('appName');
  const scrolled = useScrolled();
  const column = `mx-auto w-full px-4 ${wide ? 'max-w-3xl' : 'max-w-md'}`;
  const clear = over !== undefined && !scrolled;
  return (
    <div className="flex min-h-dvh flex-col">
      <header
        className={cn(
          over !== undefined &&
            'fixed inset-x-0 top-0 z-20 border-b transition-[background-color,border-color,color] duration-500 motion-reduce:transition-none',
          over !== undefined &&
            scrolled &&
            'border-white/60 bg-background/75 backdrop-blur-lg backdrop-saturate-150',
          clear && 'border-transparent',
        )}
        style={clear ? { color: over } : undefined}
      >
        <div className={`${column} flex items-center justify-between gap-3 py-4`}>
          <Link
            to={`/${lang}`}
            className="font-display flex min-h-tap min-w-0 items-center gap-2.5 text-title font-extrabold"
          >
            <span className="truncate">{name}</span>
          </Link>
          <LanguageToggle className={over !== undefined ? 'bg-white/75' : undefined} />
        </div>
      </header>
      <main className={`${column} flex flex-1 flex-col pb-12`}>{children}</main>
    </div>
  );
}
