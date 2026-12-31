import { useId, type ComponentProps, type ReactNode } from 'react';
import { Select as Menu } from 'radix-ui';
import { LoaderCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Radix items can't have an empty value, so '' ("not sure") travels under this name. */
const EMPTY = '__empty';

/**
 * A dropdown that looks like <Input> and opens its own menu below: white, soft shadow, roomy
 * rows, the pointed-at row washed grey. The browser's own menu can't be styled.
 */
export function Select<T extends string>({
  id,
  value,
  options,
  onValueChange,
  'aria-describedby': describedBy,
}: {
  id: string;
  'aria-describedby'?: string;
  value: T;
  options: { value: T; label: string }[];
  onValueChange: (v: T) => void;
}) {
  return (
    <Menu.Root
      value={value || EMPTY}
      onValueChange={(v) => onValueChange((v === EMPTY ? '' : v) as T)}
    >
      <Menu.Trigger
        id={id}
        aria-describedby={describedBy}
        className="flex h-tap w-full items-center justify-between gap-3 rounded-md border border-input bg-card px-4 text-left text-body text-foreground"
      >
        <span className="truncate">
          <Menu.Value />
        </span>
        <Menu.Icon>
          <svg aria-hidden viewBox="0 0 10 5" className="h-[5px] w-2.5 fill-muted-foreground">
            <path d="M0 0h10L5 5z" />
          </svg>
        </Menu.Icon>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          position="popper"
          sideOffset={4}
          collisionPadding={12}
          className="z-60 max-h-(--radix-select-content-available-height) w-(--radix-select-trigger-width) overflow-hidden rounded-xl bg-card text-foreground shadow-[0_2px_6px_rgba(20,32,43,0.16),0_12px_28px_rgba(20,32,43,0.18)]"
        >
          <Menu.Viewport className="py-2">
            {options.map((o) => (
              <Menu.Item
                key={o.value || EMPTY}
                value={o.value || EMPTY}
                className="flex min-h-tap cursor-pointer items-center px-4 text-body outline-none select-none data-highlighted:bg-background data-[state=checked]:font-semibold"
              >
                <Menu.ItemText>{o.label}</Menu.ItemText>
              </Menu.Item>
            ))}
          </Menu.Viewport>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      className={cn(
        'min-h-24 w-full rounded-md border border-input bg-card px-4 py-3 text-body text-foreground placeholder:text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}

/** Label + control + optional hint, stacked. */
export function Field({
  label,
  hint,
  htmlFor,
  error,
  children,
}: {
  label: string;
  /** Give the control aria-describedby={`${htmlFor}-hint`}. */
  hint?: string;
  htmlFor: string;
  /** Shown under the control, in place of the hint; give the control aria-describedby={`${htmlFor}-error`}. */
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-label">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-body-sm text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${htmlFor}-hint`} className="text-caption text-muted-foreground">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** Two or three mutually exclusive choices: real radio buttons drawn as a row of buttons. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-2">
      {options.map((o) => (
        <label
          key={o.value}
          className={cn(
            'relative inline-flex h-tap flex-1 cursor-pointer items-center justify-center rounded-md border px-3 text-label transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring',
            value === o.value
              ? 'border-transparent bg-brand-soft text-ink'
              : 'border-line hover:bg-accent',
          )}
        >
          <input
            type="radio"
            name={name}
            value={o.value}
            checked={value === o.value}
            onChange={() => onChange(o.value)}
            className="sr-only"
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}

/** Turns while something is being prepared or sent. The words beside it say what. */
export function Spinner() {
  return (
    <LoaderCircle aria-hidden className="size-5 shrink-0 animate-spin motion-reduce:animate-none" />
  );
}
