import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { LANGUAGES, type Language } from '@app/shared';
import { saveLanguage, switchLanguageInPath } from '@/i18n/detect';
import { useLang } from '@/lib/lang';
import { cn } from '@/lib/utils';

/** EN | BM switch: a soft knob slides to the chosen side. Keeps the current page, remembers the choice. */
export function LanguageToggle({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const current = useLang();
  const location = useLocation();
  const navigate = useNavigate();

  const choose = (lang: Language) => {
    if (lang === current) return;
    saveLanguage(lang);
    void i18n.changeLanguage(lang);
    navigate(
      {
        pathname: switchLanguageInPath(location.pathname, lang),
        search: location.search,
        hash: location.hash,
      },
      { replace: true, state: location.state },
    );
  };

  return (
    <div
      role="group"
      aria-label={t('language.label')}
      data-side={LANGUAGES.indexOf(current)}
      className={cn('lang-switch', className)}
    >
      <span aria-hidden className="lang-switch-knob" />
      {LANGUAGES.map((lang) => (
        <button
          key={lang}
          type="button"
          lang={lang}
          aria-pressed={lang === current}
          aria-label={t(`language.name.${lang}`)}
          onClick={() => choose(lang)}
          className="lang-switch-key text-label"
        >
          {t(`language.short.${lang}`)}
        </button>
      ))}
    </div>
  );
}
