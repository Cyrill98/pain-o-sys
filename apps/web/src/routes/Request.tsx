import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import {
  Check,
  ChevronDown,
  Copy,
  Eye,
  FileDown,
  ImagePlus,
  MessageCircle,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  AREAS_BY_PROPERTY,
  AREA_CONDITIONS,
  SIZE_RANGES,
  MAX_AREAS,
  PROPERTY_TYPES,
  normalizePhone,
  type AreaCondition,
  type AreaType,
  type Color,
  type CreateRequestResponse,
  type PropertyType,
  type SizeRange,
} from '@app/shared';
import { Logo } from '@/components/booking/Logo';
import { BlobImage } from '@/components/request/BlobImage';
import { PublicLayout } from '@/components/booking/PublicLayout';
import { Turnstile } from '@/components/booking/Turnstile';
import { ColorPicker } from '@/components/request/ColorPicker';
import { Field, Segmented, Select, Spinner, Textarea } from '@/components/request/fields';
import { Visualizer, type VisualizerResult } from '@/components/request/Visualizer';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { clearDraft, clearSent, loadDraft, loadSent, saveDraft, saveSent } from '@/lib/draft';
import { loadScaled, toBlob } from '@/lib/photo';
import { useErrorMessage } from '@/lib/errors';
import { useLang } from '@/lib/lang';
import {
  createRequest,
  reportWhatsappOpened,
  uploadImage,
  useColors,
  usePublicSettings,
} from '@/lib/public-api';
import { repaint } from '@/lib/repaint';
import { cn } from '@/lib/utils';
import { formatVisit, today } from '@/lib/visit';

type Step = 'property' | 'areas' | 'details' | 'contact' | 'sent';
const FORM_STEPS: Step[] = ['property', 'areas', 'details', 'contact'];

interface AreaDraft {
  key: string;
  areaType: AreaType;
  label: string;
  exterior: boolean;
  /** '' = not sure; 'exact' shows the number field. */
  sizeChoice: SizeRange | 'exact' | '';
  sizeSqft: string;
  condition: AreaCondition;
  furnished: boolean;
  colorId: string | null;
  original: Blob | null;
  snapshot: Blob | null;
  snapshotUrl: string | null;
  mask: Uint8Array | null;
}

const PERIODS = ['morning', 'afternoon', 'evening'] as const;

const EMPTY_CONTACT = {
  name: '',
  phone: '',
  town: '',
  address: '',
  visitDate: '',
  visitTime: '',
  notes: '',
};

interface Draft {
  property: PropertyType | null;
  areas: AreaDraft[];
  contact: typeof EMPTY_CONTACT;
  consent: boolean;
  homeColor?: string | null;
  /** Filled-in areas the chosen property doesn't offer, kept in case they switch back. */
  shelved?: AreaDraft[];
}

interface Sent {
  result: CreateRequestResponse;
  areas: AreaDraft[];
}

type FieldKey = 'name' | 'phone' | 'visit' | 'consent' | 'check';
const FIELD_IDS: Record<FieldKey, string> = {
  name: 'c-name',
  phone: 'c-phone',
  visit: 'c-visit-date',
  consent: 'c-consent',
  check: 'c-check',
};

let counter = 0;
const newArea = (areaType: AreaType): AreaDraft => ({
  // Unique across reloads, so areas restored from the draft never collide with new ones.
  key: `a${Date.now().toString(36)}-${++counter}`,
  areaType,
  label: '',
  exterior: areaType === 'exterior_wall' || areaType === 'fence',
  sizeChoice: '',
  sizeSqft: '',
  condition: 'good',
  furnished: false,
  colorId: null,
  original: null,
  snapshot: null,
  snapshotUrl: null,
  mask: null,
});

/**
 * The page "Save as PDF" prints, hidden on screen: the request as it was sent, with the color
 * previews and photos. The message's greeting (first two lines) and painter-only link (last two) are left off.
 */
function RequestSheet({ message, areas }: { message: string; areas: AreaDraft[] }) {
  const { t } = useTranslation('request');
  const lang = useLang();
  return (
    <div className="hidden flex-col gap-4 text-ink print:flex">
      <Logo className="h-11 w-auto self-start" />
      <div>
        <h1 className="font-display text-display-md">{t('sent.sheetTitle')}</h1>
        <p className="text-body-sm">{new Date().toLocaleDateString(`${lang}-MY`)}</p>
      </div>
      <p className="text-body-sm whitespace-pre-wrap">
        {message.split('\n').slice(2, -2).join('\n')}
      </p>
      {areas.map(
        (a) =>
          (a.snapshot ?? a.original) && (
            <figure key={a.key} className="break-inside-avoid">
              <BlobImage blob={(a.snapshot ?? a.original)!} className="max-h-72 rounded-md" />
              <figcaption className="text-caption">
                {a.label || t(`areas.names.${a.areaType}`)}
              </figcaption>
            </figure>
          ),
      )}
      <p className="text-caption">{t('sent.sheetNote')}</p>
    </div>
  );
}

export function Request() {
  const { t } = useTranslation('request');
  const { t: tc } = useTranslation();
  const lang = useLang();
  const errorMessage = useErrorMessage();
  const colorsQuery = useColors();
  const settings = usePublicSettings();
  const colors = useMemo(() => colorsQuery.data ?? [], [colorsQuery.data]);

  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const [restored, setRestored] = useState(false);
  // The color chosen on the home wall. It fills in the first area.
  const [picked] = useState(() => (location.state as { colorId?: string } | null)?.colorId ?? null);
  const [homeColor, setHomeColor] = useState(picked);
  const [reloadedSent] = useState(() => params.get('step') === 'sent');
  const [property, setProperty] = useState<PropertyType | null>(null);
  const [areas, setAreas] = useState<AreaDraft[]>([]);
  const [shelved, setShelved] = useState<AreaDraft[]>([]);
  const [contact, setContact] = useState(EMPTY_CONTACT);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [consent, setConsent] = useState(false);
  const [token, setToken] = useState('');
  const [tokenReset, setTokenReset] = useState(0);
  const [busy, setBusy] = useState<'upload' | 'send' | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [result, setResult] = useState<CreateRequestResponse | null>(null);
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [removed, setRemoved] = useState<{ area: AreaDraft; index: number } | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  /** The area whose photo is being prepared. */
  const [addingPhoto, setAddingPhoto] = useState<string | null>(null);
  const [upload, setUpload] = useState({ done: 0, total: 0 });
  const top = useRef<HTMLDivElement>(null);

  // Free object URLs of preview thumbnails when leaving the page.
  const urls = useRef<string[]>([]);
  useEffect(() => {
    const list = urls.current;
    return () => list.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  // Each step (and the open visualizer) is a browser history entry, so Back goes back one
  // screen instead of leaving the request. A step the draft can't support falls back.
  const wanted = (params.get('step') ?? 'property') as Step;
  const step: Step = result
    ? 'sent'
    : !property || !FORM_STEPS.includes(wanted)
      ? 'property'
      : areas.length === 0 && wanted !== 'property'
        ? 'areas'
        : wanted;
  const previewFor = params.get('preview');

  const push = (next: { step: Step; preview?: string }) =>
    setParams(next.preview ? { step: next.step, preview: next.preview } : { step: next.step }, {
      state: { inFlow: true },
    });
  const goBack = (fallback: Step) => {
    if ((location.state as { inFlow?: boolean } | null)?.inFlow) void navigate(-1);
    else setParams({ step: fallback }, { replace: true });
  };

  // Bring back an unfinished request, then keep it saved while the guest works.
  useEffect(() => {
    let cancelled = false;
    const withThumbnail = (a: AreaDraft) => {
      const url = a.snapshot ? URL.createObjectURL(a.snapshot) : null;
      if (url) urls.current.push(url);
      return { ...a, snapshotUrl: url };
    };
    // Only a reload of the last screen brings it back; a new visit starts a new request.
    const last = reloadedSent ? loadSent<Sent>() : Promise.resolve(null);
    void Promise.all([last, loadDraft<Draft>()]).then(([sent, draft]) => {
      if (cancelled) return;
      if (sent) {
        setAreas(sent.areas.map(withThumbnail));
        setResult(sent.result);
      } else if (draft) {
        setProperty(draft.property);
        setShelved(draft.shelved ?? []);
        setAreas(
          draft.areas.map((a) =>
            // Drafts saved before size ranges only have the typed number.
            withThumbnail({ ...a, sizeChoice: a.sizeChoice ?? (a.sizeSqft ? 'exact' : '') }),
          ),
        );
        // Older drafts may lack newer fields.
        setContact({ ...EMPTY_CONTACT, ...draft.contact });
        setConsent(draft.consent);
        setHomeColor((c) => c ?? draft.homeColor ?? null);
      }
      // A color just chosen fills a first area that has none yet.
      if (picked)
        setAreas((list) =>
          list.map((a, i) => (i === 0 && !a.colorId ? { ...a, colorId: picked } : a)),
        );
      setRestored(true);
    });
    return () => {
      cancelled = true;
    };
  }, [picked, reloadedSent]);

  useEffect(() => {
    if (!restored || result || !property) return;
    const timer = setTimeout(() => {
      void saveDraft<Draft>({
        property,
        areas: areas.map((a) => ({ ...a, snapshotUrl: null })),
        contact,
        homeColor,
        shelved: shelved.map((a) => ({ ...a, snapshotUrl: null })),
        consent,
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [restored, result, property, areas, contact, consent, homeColor, shelved]);

  // On a new step, start at the top and move focus to its heading, so screen readers announce it.
  // The step first shown is left alone.
  const shownStep = useRef<Step | null>(null);
  useEffect(() => {
    if (!restored) return;
    const moved = shownStep.current !== null && shownStep.current !== step;
    shownStep.current = step;
    top.current?.scrollIntoView({ block: 'start' });
    if (moved)
      top.current
        ?.querySelector<HTMLElement>('[data-step-heading]')
        ?.focus({ preventScroll: true });
  }, [step, restored]);

  const update = (key: string, patch: Partial<AreaDraft>) =>
    setAreas((list) => list.map((a) => (a.key === key ? { ...a, ...patch } : a)));

  const thumbnail = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    urls.current.push(url);
    return url;
  };

  const chooseProperty = (p: PropertyType) => {
    if (p !== property) {
      // Each property offers its own areas. Nothing is thrown away: the rest wait on the shelf.
      const offered: readonly AreaType[] = AREAS_BY_PROPERTY[p];
      const all = [...areas, ...shelved.map((x) => ({ ...x, snapshotUrl: thumbnailOf(x) }))];
      setAreas(all.filter((x) => offered.includes(x.areaType)));
      setShelved(all.filter((x) => !offered.includes(x.areaType)));
      setRemoved(null);
    }
    setProperty(p);
    push({ step: 'areas' });
  };

  const thumbnailOf = (a: AreaDraft) =>
    a.snapshotUrl ?? (a.snapshot ? thumbnail(a.snapshot) : null);

  /** Removes an area, keeping it for Undo if anything had been filled in. */
  const removeArea = (key: string) => {
    const index = areas.findIndex((x) => x.key === key);
    const area = areas[index];
    if (!area) return;
    const filled = area.label || area.colorId || area.sizeChoice || area.original;
    setRemoved(filled ? { area, index } : null);
    setAreas((list) => list.filter((x) => x.key !== key));
  };
  const undoRemove = () => {
    if (!removed) return;
    setAreas((list) =>
      list.length >= MAX_AREAS
        ? list
        : [...list.slice(0, removed.index), removed.area, ...list.slice(removed.index)],
    );
    setRemoved(null);
  };

  const toggleArea = (type: AreaType) => {
    const found = areas.find((a) => a.areaType === type);
    if (found) {
      // Unticking removes every area of this type; Undo brings back the first.
      removeArea(found.key);
      setAreas((list) => list.filter((a) => a.areaType !== type));
      return;
    }
    setAreas((list) =>
      list.length >= MAX_AREAS
        ? list
        : [...list, { ...newArea(type), colorId: list.length ? null : homeColor }],
    );
  };

  /** A photo of the wall as it is, without painting it. */
  const addPhoto = async (key: string, file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);
    setAddingPhoto(key);
    try {
      const original = await toBlob(await loadScaled(file));
      update(key, { original, mask: null, snapshot: null, snapshotUrl: null });
    } catch {
      setPhotoError(key);
    } finally {
      setAddingPhoto(null);
    }
  };

  const duplicate = (a: AreaDraft) =>
    setAreas((list) => {
      if (list.length >= MAX_AREAS) return list;
      const i = list.findIndex((x) => x.key === a.key);
      const copy = { ...newArea(a.areaType), exterior: a.exterior, condition: a.condition };
      return [...list.slice(0, i + 1), copy, ...list.slice(i + 1)];
    });

  const onPreview = (areaKey: string, r: VisualizerResult) => {
    update(areaKey, {
      colorId: r.colorId,
      original: r.original,
      snapshot: r.snapshot,
      snapshotUrl: thumbnail(r.snapshot),
      mask: r.mask,
    });
    goBack('details');
  };

  /** A new color must never travel with a picture of the old one: repaint it, or drop it. */
  const chooseColor = (area: AreaDraft, color: Color) => {
    if (color.id === area.colorId) return;
    update(area.key, { colorId: color.id, snapshot: null, snapshotUrl: null });
    const { original, mask, key } = area;
    if (!original || !mask) return;
    void repaint(original, mask, color.hex)
      .then((snapshot) => {
        const url = thumbnail(snapshot);
        setAreas((list) =>
          list.map((a) =>
            a.key === key && a.colorId === color.id ? { ...a, snapshot, snapshotUrl: url } : a,
          ),
        );
      })
      .catch(() => update(key, { original: null, mask: null }));
  };

  const colorOf = (id: string | null): Color | undefined => colors.find((c) => c.id === id);
  const previewCount = areas.filter((a) => a.snapshot).length;
  // Drafts saved before the time buttons hold a clock time, which is left out.
  const period = PERIODS.find((p) => p === contact.visitTime);
  const visitText = formatVisit(
    contact.visitDate,
    period ? t(`contact.periods.${period}`) : '',
    lang,
  );
  // The spam-check key comes from the server, so it can be set without rebuilding the app.
  const siteKey = settings.data?.turnstileSiteKey ?? null;
  const needsToken = Boolean(siteKey);
  const phoneError = () => (normalizePhone(contact.phone) ? undefined : t('contact.errors.phone'));

  /** Everything still missing, in page order. Send stays tappable and explains. */
  const validate = (): Partial<Record<FieldKey, string>> => {
    const found: Partial<Record<FieldKey, string>> = {};
    if (!contact.name.trim()) found.name = t('contact.errors.name');
    const phone = phoneError();
    if (phone) found.phone = phone;
    if (contact.visitDate && contact.visitDate < today()) found.visit = t('contact.errors.visit');
    if (!consent) found.consent = t('contact.errors.consent');
    if (needsToken && !token) found.check = t('contact.errors.check');
    return found;
  };
  const clearError = (key: FieldKey) =>
    setFieldErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!property || !settings.isSuccess || busy) return;
    const found = validate();
    setFieldErrors(found);
    const first = (Object.keys(FIELD_IDS) as FieldKey[]).find((k) => found[k]);
    if (first) {
      const el = document.getElementById(FIELD_IDS[first]);
      el?.scrollIntoView({ block: 'center' });
      el?.focus({ preventScroll: true });
      return;
    }
    setError(null);
    try {
      const total = areas.flatMap((a) => [a.original, a.snapshot]).filter(Boolean).length;
      setUpload({ done: 0, total });
      setBusy(total ? 'upload' : 'send');
      const send = async (photo: Blob) => {
        const id = await uploadImage(photo);
        setUpload((u) => ({ ...u, done: u.done + 1 }));
        return id;
      };
      const withPhotos = await Promise.all(
        areas.map(async (a) => ({
          a,
          originalPhotoId: a.original ? await send(a.original) : null,
          snapshotId: a.snapshot ? await send(a.snapshot) : null,
        })),
      );
      setBusy('send');
      const res = await createRequest({
        name: contact.name,
        phone: contact.phone,
        town: contact.town,
        address: contact.address,
        preferredDates: visitText,
        notes: contact.notes,
        propertyType: property,
        lang,
        consent: true,
        turnstileToken: token,
        areas: withPhotos.map(({ a, originalPhotoId, snapshotId }) => ({
          areaType: a.areaType,
          label: a.label || undefined,
          exterior: a.exterior,
          sizeSqft: a.sizeChoice === 'exact' && Number(a.sizeSqft) ? Number(a.sizeSqft) : undefined,
          sizeRange: a.sizeChoice && a.sizeChoice !== 'exact' ? a.sizeChoice : undefined,
          condition: a.condition,
          furnished: a.furnished,
          colorId: a.colorId,
          originalPhotoId,
          snapshotId,
        })),
      });
      setResult(res);
      void saveSent<Sent>({ result: res, areas: areas.map((a) => ({ ...a, snapshotUrl: null })) });
      void clearDraft();
      setParams({ step: 'sent' }, { replace: true });
    } catch (err) {
      setError(err);
      setToken('');
      setTokenReset((n) => n + 1);
    } finally {
      setBusy(null);
    }
  };

  const copyMessage = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.message);
      setCopied(true);
    } catch {
      setCopyFailed(true); // show the text so it can be copied by hand
    }
  };

  const stepIndex = FORM_STEPS.indexOf(step);
  const back = () => goBack(FORM_STEPS[Math.max(0, stepIndex - 1)]!);
  const previewArea = areas.find((a) => a.key === previewFor);

  if (!restored) {
    return (
      <PublicLayout>
        <p className="py-6 text-muted-foreground">{tc('loading')}</p>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div ref={top} className="flex flex-col gap-6">
        {step !== 'sent' && (
          <nav aria-label={t('stepLabel', { n: stepIndex + 1, total: FORM_STEPS.length })}>
            <ol className="flex gap-1.5">
              {FORM_STEPS.map((s, i) => (
                <li
                  key={s}
                  aria-current={s === step ? 'step' : undefined}
                  className={cn(
                    'h-1.5 flex-1 rounded-md',
                    i <= stepIndex ? 'bg-brand-text' : 'bg-line',
                  )}
                />
              ))}
            </ol>
            <p className="mt-2 text-caption text-muted-foreground">
              {t('stepLabel', { n: stepIndex + 1, total: FORM_STEPS.length })} ·{' '}
              {t(`steps.${step}`)}
            </p>
          </nav>
        )}

        {step === 'property' && (restored || !reloadedSent) && (
          <section className="flex flex-col gap-4">
            <h1
              data-step-heading
              tabIndex={-1}
              className="font-display text-display-md outline-none"
            >
              {t('property.title')}
            </h1>
            {colorOf(homeColor) && (
              <p className="flex items-center gap-3 text-body-sm">
                <span
                  aria-hidden
                  className="size-8 shrink-0 rounded-md border border-line"
                  style={{ backgroundColor: colorOf(homeColor)?.hex }}
                />
                {t('property.yourColor', { name: colorOf(homeColor)?.name })}
              </p>
            )}
            <ul className="grid grid-cols-2 gap-3">
              {PROPERTY_TYPES.map((p) => (
                <li key={p}>
                  <button
                    type="button"
                    onClick={() => chooseProperty(p)}
                    aria-pressed={property === p}
                    className={cn(
                      'flex min-h-20 w-full items-center justify-center rounded-lg border bg-card px-3 py-4 text-center text-label shadow-soft transition-colors hover:bg-accent',
                      property === p ? 'border-ink ring-2 ring-ink' : 'border-line',
                    )}
                  >
                    {t(`property.options.${p}`)}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {step === 'areas' && property && (
          <section className="flex flex-col gap-4">
            <div>
              <h1
                data-step-heading
                tabIndex={-1}
                className="font-display text-display-md outline-none"
              >
                {t('areas.title')}
              </h1>
              <p className="mt-1 text-body-sm text-muted-foreground">{t('areas.hint')}</p>
            </div>
            <ul className="flex flex-col gap-2">
              {AREAS_BY_PROPERTY[property].map((type) => {
                const on = areas.some((a) => a.areaType === type);
                return (
                  <li key={type}>
                    <button
                      type="button"
                      onClick={() => toggleArea(type)}
                      aria-pressed={on}
                      className={cn(
                        'flex min-h-tap w-full items-center justify-between gap-3 rounded-md border bg-card px-4 text-left text-body transition-colors hover:bg-accent',
                        on ? 'border-ink ring-2 ring-ink' : 'border-line',
                      )}
                    >
                      {t(`areas.names.${type}`)}
                      {on && <Check className="size-5 text-brand-text" aria-hidden />}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="flex gap-3">
              <Button type="button" variant="outline" className="flex-1" onClick={back}>
                {tc('back')}
              </Button>
              <Button
                type="button"
                className="flex-1"
                disabled={areas.length === 0}
                onClick={() => push({ step: 'details' })}
              >
                {tc('next')}
              </Button>
            </div>
            {areas.length === 0 && (
              <p className="text-caption text-muted-foreground">{t('areas.none')}</p>
            )}
          </section>
        )}

        {step === 'details' && (
          <section className="flex flex-col gap-4">
            <div>
              <h1
                data-step-heading
                tabIndex={-1}
                className="font-display text-display-md outline-none"
              >
                {t('details.title')}
              </h1>
              <p className="mt-1 text-body-sm text-muted-foreground">{t('details.hint')}</p>
            </div>
            {areas.map((a) => {
              const color = colorOf(a.colorId);
              const open = pickerFor === a.key;
              return (
                <Card key={a.key}>
                  <CardContent className="flex flex-col gap-5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-title">{t(`areas.names.${a.areaType}`)}</h2>
                      <div className="flex gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => duplicate(a)}
                          disabled={areas.length >= MAX_AREAS}
                          aria-label={t('details.duplicate')}
                        >
                          <Plus />
                        </Button>
                        {areas.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => removeArea(a.key)}
                            aria-label={t('details.removeArea')}
                          >
                            <Trash2 />
                          </Button>
                        )}
                      </div>
                    </div>

                    <Field label={t('details.label')} htmlFor={`label-${a.key}`}>
                      <Input
                        id={`label-${a.key}`}
                        value={a.label}
                        maxLength={60}
                        placeholder={t('details.labelPlaceholder')}
                        onChange={(e) => update(a.key, { label: e.target.value })}
                      />
                    </Field>

                    <div className="flex flex-col gap-2">
                      <span className="text-label">{t('details.color')}</span>
                      <button
                        type="button"
                        onClick={() => setPickerFor(open ? null : a.key)}
                        aria-expanded={open}
                        className="flex min-h-tap items-center gap-3 rounded-md border border-input bg-card px-3 text-left"
                      >
                        <span
                          aria-hidden
                          className="size-8 shrink-0 rounded-md border border-line"
                          style={{ backgroundColor: color?.hex ?? 'transparent' }}
                        />
                        <span className="flex-1 truncate">
                          {color
                            ? [color.name, color.code].filter(Boolean).join(' · ')
                            : t('details.noColor')}
                        </span>
                        <span className="text-label text-brand-text">
                          {color ? t('details.change') : t('details.pick')}
                        </span>
                        <ChevronDown
                          className={cn('size-4 transition-transform', open && 'rotate-180')}
                          aria-hidden
                        />
                      </button>
                      {open && (
                        <ColorPicker
                          colors={colors}
                          value={a.colorId}
                          onChange={(c) => {
                            chooseColor(a, c);
                            setPickerFor(null);
                          }}
                        />
                      )}
                    </div>

                    {a.snapshotUrl ? (
                      <div className="flex flex-col gap-2">
                        <img
                          src={a.snapshotUrl}
                          alt={t('details.previewDone')}
                          className="w-full rounded-md border border-line"
                        />
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            className="flex-1"
                            onClick={() => push({ step: 'details', preview: a.key })}
                          >
                            <Eye />
                            {t('details.previewAgain')}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() =>
                              update(a.key, {
                                original: null,
                                snapshot: null,
                                snapshotUrl: null,
                                mask: null,
                              })
                            }
                          >
                            {t('details.removePreview')}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => push({ step: 'details', preview: a.key })}
                        disabled={colors.length === 0}
                      >
                        <Eye />
                        {t('details.preview')}
                      </Button>
                    )}

                    {!a.snapshotUrl && (
                      <div className="flex flex-col gap-2">
                        {a.original ? (
                          <>
                            <BlobImage
                              blob={a.original}
                              alt={t('details.photoAlt')}
                              className="w-full rounded-md border border-line"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              onClick={() => update(a.key, { original: null, mask: null })}
                            >
                              {t('details.removePhoto')}
                            </Button>
                          </>
                        ) : (
                          <label className="inline-flex min-h-tap cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-input bg-card px-4 text-label focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ring">
                            {addingPhoto === a.key ? (
                              <Spinner />
                            ) : (
                              <ImagePlus className="size-5" aria-hidden />
                            )}
                            <span aria-live="polite">
                              {addingPhoto === a.key
                                ? t('visualizer.working')
                                : t('details.addPhoto')}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              disabled={addingPhoto !== null}
                              onChange={(e) => {
                                void addPhoto(a.key, e.target.files?.[0]);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        )}
                        {photoError === a.key && (
                          <p role="alert" className="text-body-sm text-danger">
                            {t('visualizer.loadFailed')}
                          </p>
                        )}
                      </div>
                    )}

                    <Field
                      label={t('details.size')}
                      hint={t('details.sizeHint')}
                      htmlFor={`size-${a.key}`}
                    >
                      <Select
                        id={`size-${a.key}`}
                        aria-describedby={`size-${a.key}-hint`}
                        value={a.sizeChoice}
                        onValueChange={(sizeChoice) => update(a.key, { sizeChoice })}
                        options={[
                          { value: '' as AreaDraft['sizeChoice'], label: t('details.sizeUnsure') },
                          ...SIZE_RANGES.map((r) => ({
                            value: r,
                            label: t(`details.sizes.${r}`),
                          })),
                          { value: 'exact', label: t('details.sizeExact') },
                        ]}
                      />
                    </Field>

                    {a.sizeChoice === 'exact' && (
                      <Field label={t('details.sizeNumber')} htmlFor={`sqft-${a.key}`}>
                        <Input
                          id={`sqft-${a.key}`}
                          inputMode="numeric"
                          value={a.sizeSqft}
                          onChange={(e) =>
                            update(a.key, {
                              sizeSqft: e.target.value.replace(/\D/g, '').slice(0, 6),
                            })
                          }
                        />
                      </Field>
                    )}

                    <Segmented
                      label={t('details.where')}
                      value={a.exterior ? 'out' : 'in'}
                      onChange={(v) => update(a.key, { exterior: v === 'out' })}
                      options={[
                        { value: 'in', label: t('details.interior') },
                        { value: 'out', label: t('details.exterior') },
                      ]}
                    />

                    <Field label={t('details.condition')} htmlFor={`cond-${a.key}`}>
                      <Select
                        id={`cond-${a.key}`}
                        value={a.condition}
                        onValueChange={(condition) => update(a.key, { condition })}
                        options={AREA_CONDITIONS.map((c) => ({
                          value: c,
                          label: t(`details.conditions.${c}`),
                        }))}
                      />
                    </Field>

                    <div className="flex items-center justify-between gap-3">
                      <label htmlFor={`furn-${a.key}`} className="text-body">
                        {t('details.furnished')}
                      </label>
                      <Switch
                        id={`furn-${a.key}`}
                        checked={a.furnished}
                        onCheckedChange={(v) => update(a.key, { furnished: v })}
                      />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            <div className="flex gap-3">
              <Button type="button" variant="outline" className="flex-1" onClick={back}>
                {tc('back')}
              </Button>
              <Button type="button" className="flex-1" onClick={() => push({ step: 'contact' })}>
                {tc('next')}
              </Button>
            </div>
          </section>
        )}

        {removed && (step === 'areas' || step === 'details') && (
          <div
            role="status"
            className="sticky bottom-3 z-10 mt-4 flex items-center justify-between gap-3 rounded-md bg-ink px-4 py-2 text-body-sm text-card shadow-soft"
          >
            <span>
              {t('undo.removed', {
                name: removed.area.label || t(`areas.names.${removed.area.areaType}`),
              })}
            </span>
            <button
              type="button"
              className="min-h-tap px-3 font-semibold underline"
              onClick={undoRemove}
            >
              {t('undo.action')}
            </button>
          </div>
        )}

        {step === 'contact' && (
          <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-5" noValidate>
            <h1
              data-step-heading
              tabIndex={-1}
              className="font-display text-display-md outline-none"
            >
              {t('contact.title')}
            </h1>

            <Card>
              <CardContent className="flex flex-col gap-5">
                <h2 className="text-title">{t('contact.about')}</h2>
                <Field label={t('contact.name')} htmlFor="c-name" error={fieldErrors.name}>
                  <Input
                    id="c-name"
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? 'c-name-error' : undefined}
                    autoComplete="name"
                    maxLength={80}
                    value={contact.name}
                    onChange={(e) => {
                      setContact({ ...contact, name: e.target.value });
                      clearError('name');
                    }}
                    required
                  />
                </Field>
                <Field
                  label={t('contact.phone')}
                  hint={t('contact.phoneHelp')}
                  htmlFor="c-phone"
                  error={fieldErrors.phone}
                >
                  <Input
                    id="c-phone"
                    aria-invalid={Boolean(fieldErrors.phone)}
                    aria-describedby={fieldErrors.phone ? 'c-phone-error' : 'c-phone-hint'}
                    onBlur={() => {
                      if (contact.phone.trim())
                        setFieldErrors((e) => ({ ...e, phone: phoneError() }));
                    }}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="012-345 6789"
                    value={contact.phone}
                    onChange={(e) => {
                      setContact({ ...contact, phone: e.target.value });
                      clearError('phone');
                    }}
                    required
                  />
                </Field>
                <Field label={t('contact.town')} htmlFor="c-town">
                  <Input
                    id="c-town"
                    autoComplete="address-level2"
                    maxLength={80}
                    value={contact.town}
                    onChange={(e) => setContact({ ...contact, town: e.target.value })}
                  />
                </Field>
                <Field label={t('contact.address')} htmlFor="c-address">
                  <Input
                    id="c-address"
                    autoComplete="street-address"
                    maxLength={200}
                    value={contact.address}
                    onChange={(e) => setContact({ ...contact, address: e.target.value })}
                  />
                </Field>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <fieldset className="flex flex-col gap-4">
                  <legend className="float-left mb-4 w-full text-title">
                    {t('contact.dates')}
                  </legend>
                  <Field
                    label={t('contact.visitDate')}
                    htmlFor="c-visit-date"
                    error={fieldErrors.visit}
                  >
                    <Input
                      id="c-visit-date"
                      type="date"
                      min={today()}
                      value={contact.visitDate}
                      aria-invalid={Boolean(fieldErrors.visit)}
                      aria-describedby={fieldErrors.visit ? 'c-visit-date-error' : undefined}
                      onChange={(e) => {
                        setContact({ ...contact, visitDate: e.target.value });
                        clearError('visit');
                      }}
                    />
                  </Field>
                  <div
                    role="group"
                    aria-label={t('contact.visitTime')}
                    className="flex flex-col gap-2"
                  >
                    <span className="text-label">{t('contact.visitTime')}</span>
                    <div className="flex gap-2">
                      {PERIODS.map((p) => (
                        <button
                          key={p}
                          type="button"
                          aria-pressed={contact.visitTime === p}
                          disabled={!contact.visitDate}
                          onClick={() =>
                            setContact({ ...contact, visitTime: contact.visitTime === p ? '' : p })
                          }
                          className={cn(
                            'inline-flex min-h-tap flex-1 items-center justify-center rounded-md border px-2 text-label transition-colors disabled:opacity-50',
                            contact.visitTime === p && contact.visitDate
                              ? 'border-ink bg-brand-soft text-ink'
                              : 'border-input enabled:hover:bg-accent',
                          )}
                        >
                          {t(`contact.periods.${p}`)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="text-caption text-muted-foreground">{t('contact.datesHelp')}</p>
                </fieldset>
              </CardContent>
            </Card>

            <Card>
              <CardContent>
                <Field label={t('contact.notes')} htmlFor="c-notes">
                  <Textarea
                    id="c-notes"
                    maxLength={600}
                    value={contact.notes}
                    onChange={(e) => setContact({ ...contact, notes: e.target.value })}
                  />
                </Field>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex flex-col gap-4">
                <div>
                  <h2 className="text-title">{t('contact.summary')}</h2>
                  <p className="text-body-sm text-muted-foreground">
                    {property && t(`property.options.${property}`)} ·{' '}
                    {t('contact.areasCount', { count: areas.length })}
                    {previewCount > 0 && ` · ${t('contact.previews', { count: previewCount })}`}
                  </p>
                </div>
                <ul className="flex flex-col gap-3">
                  {areas.map((a) => {
                    const c = colorOf(a.colorId);
                    const photo = a.snapshot ?? a.original;
                    const size =
                      a.sizeChoice === 'exact'
                        ? a.sizeSqft && `${a.sizeSqft} sqft`
                        : a.sizeChoice && t(`details.sizes.${a.sizeChoice}`);
                    return (
                      <li key={a.key} className="flex items-center gap-3">
                        {photo ? (
                          <BlobImage
                            blob={photo}
                            className="size-12 shrink-0 rounded-md border border-line object-cover"
                          />
                        ) : (
                          <span
                            aria-hidden
                            className={cn(
                              'size-12 shrink-0 rounded-md border',
                              c ? 'border-line' : 'border-dashed border-input',
                            )}
                            style={{ backgroundColor: c?.hex }}
                          />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block text-label break-words">
                            {a.label || t(`areas.names.${a.areaType}`)}
                          </span>
                          <span className="block text-body-sm text-muted-foreground">
                            {[c ? c.name : t('details.noColor'), size].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <div className="border-t border-line pt-3">
                  <p className="text-caption text-muted-foreground">{t('contact.visit')}</p>
                  <p className="text-label">{visitText || t('contact.noVisit')}</p>
                </div>
              </CardContent>
            </Card>

            <label className="flex items-start gap-3 text-body-sm">
              <input
                id="c-consent"
                type="checkbox"
                checked={consent}
                aria-invalid={Boolean(fieldErrors.consent)}
                aria-describedby={fieldErrors.consent ? 'c-consent-error' : undefined}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  clearError('consent');
                }}
                className="mt-1 size-5 shrink-0 accent-[var(--brand-text)]"
              />
              <span>
                {t('contact.consent')}{' '}
                <Link to={`/${lang}/privacy`} className="text-brand-text underline" target="_blank">
                  {t('contact.privacy')}
                </Link>
              </span>
            </label>

            {fieldErrors.consent && (
              <p id="c-consent-error" className="-mt-3 text-body-sm text-danger">
                {fieldErrors.consent}
              </p>
            )}

            <div id="c-check" tabIndex={-1}>
              <Turnstile onToken={setToken} lang={lang} siteKey={siteKey} resetKey={tokenReset} />
              {fieldErrors.check && !token && (
                <p className="mt-2 text-body-sm text-danger">{fieldErrors.check}</p>
              )}
            </div>

            {Object.values(fieldErrors).some(Boolean) && (
              <p
                role="alert"
                className="rounded-md bg-danger-soft px-4 py-3 text-body-sm text-danger"
              >
                {t('contact.errors.summary')}
              </p>
            )}

            {error != null && (
              <p
                role="alert"
                className="rounded-md bg-danger-soft px-4 py-3 text-body-sm text-danger"
              >
                {errorMessage(error)}
              </p>
            )}

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={back}
                disabled={busy !== null}
              >
                {tc('back')}
              </Button>
              <Button
                type="submit"
                className="flex-[2]"
                disabled={!settings.isSuccess || busy !== null}
              >
                {busy && <Spinner />}
                <span aria-live="polite">
                  {busy === 'upload'
                    ? t('contact.uploading', {
                        n: Math.min(upload.done + 1, upload.total),
                        total: upload.total,
                      })
                    : busy === 'send'
                      ? t('contact.submitting')
                      : t('contact.submit')}
                </span>
              </Button>
            </div>
          </form>
        )}

        {step === 'sent' && result && <RequestSheet message={result.message} areas={areas} />}
        {step === 'sent' && result && (
          <section className="flex flex-col gap-5 print:hidden">
            <h1
              data-step-heading
              tabIndex={-1}
              className="font-display text-display-md outline-none"
            >
              {t('sent.title')}
            </h1>
            <p className="text-body">{opened ? t('sent.opened') : t('sent.body')}</p>

            {result.whatsappUrl ? (
              <Button asChild className="w-full">
                <a
                  href={result.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    setOpened(true);
                    void reportWhatsappOpened(result.id, result.token).catch(() => undefined);
                  }}
                >
                  <MessageCircle />
                  {t('sent.open')}
                </a>
              </Button>
            ) : (
              settings.isSuccess && (
                <p className="rounded-md bg-clay-soft px-4 py-3 text-body-sm text-clay-text">
                  {t('sent.noWhatsapp')}
                </p>
              )
            )}

            <section aria-labelledby="sent-summary" className="flex flex-col gap-3">
              <h2 id="sent-summary" className="text-title">
                {t('sent.summary')}
              </h2>
              <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-card">
                {areas.map((a) => {
                  const c = colorOf(a.colorId);
                  return (
                    <li key={a.key} className="flex items-center gap-3 p-3">
                      {a.snapshotUrl ? (
                        <img
                          src={a.snapshotUrl}
                          alt=""
                          className="size-14 rounded-md object-cover"
                        />
                      ) : (
                        <span
                          aria-hidden
                          className="size-14 shrink-0 rounded-md border border-line"
                          style={{ backgroundColor: c?.hex ?? 'transparent' }}
                        />
                      )}
                      <span className="min-w-0">
                        <span className="block text-label">
                          {a.label || t(`areas.names.${a.areaType}`)}
                        </span>
                        <span className="block text-body-sm text-muted-foreground">
                          {c ? [c.name, c.code].filter(Boolean).join(' · ') : t('details.noColor')}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
              <Button type="button" variant="outline" onClick={() => window.print()}>
                <FileDown />
                {t('sent.pdf')}
              </Button>
              <p className="text-caption text-muted-foreground">{t('sent.fallback')}</p>
              <Button type="button" variant="outline" onClick={() => void copyMessage()}>
                {copied ? <Check /> : <Copy />}
                {copied ? t('sent.copied') : t('sent.copy')}
              </Button>
              {copyFailed && (
                <Textarea
                  readOnly
                  value={result.message}
                  aria-label={t('sent.copy')}
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-h-40 text-body-sm"
                />
              )}
            </section>

            <Button asChild variant="ghost">
              <Link to={`/${lang}`} reloadDocument onClick={() => void clearSent()}>
                {t('sent.again')}
              </Link>
            </Button>
          </section>
        )}
      </div>

      {previewArea && (
        <Visualizer
          colors={colors}
          initialColorId={previewArea.colorId}
          initialPhoto={previewArea.snapshot ? null : previewArea.original}
          onCancel={() => goBack('details')}
          onDone={(r) => onPreview(previewArea.key, r)}
        />
      )}
    </PublicLayout>
  );
}
