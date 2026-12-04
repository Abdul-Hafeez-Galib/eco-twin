import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`card ${className}`}>{children}</div>;
}

export function SectionTitle({ icon, title, intro }: { icon?: ReactNode; title: string; intro?: string }) {
  return (
    <header className="mb-5">
      <h1 className="flex items-center gap-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
        {icon && <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">{icon}</span>}
        {title}
      </h1>
      {intro && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">{intro}</p>}
    </header>
  );
}

export interface SegOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

/** Pill-style single choice. */
export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: SegOption<T>[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full bg-brand-soft p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition ${
            value === o.value ? 'bg-card text-brand shadow-card' : 'text-brand/80 hover:text-brand'
          }`}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Accessible dialog: bottom sheet on phones, centred panel on larger screens. */
export function Sheet({ open, onClose, title, closeLabel, children }: { open: boolean; onClose: () => void; title: string; closeLabel: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-0 mt-auto max-h-[88dvh] w-full max-w-none rounded-t-3xl bg-card p-0 text-ink backdrop:bg-black/45 backdrop:backdrop-blur-sm sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      <div className="sticky top-0 flex items-center justify-between border-b border-line bg-card px-5 py-4">
        <h2 id={titleId} className="text-lg font-bold">{title}</h2>
        <button type="button" onClick={onClose} className="grid size-10 place-items-center rounded-full hover:bg-bg" aria-label={closeLabel}>
          <X className="size-5" />
        </button>
      </div>
      <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">{children}</div>
    </dialog>
  );
}

export function Stat({ label, value, tone = 'ink', sub }: { label: string; value: string; tone?: 'ink' | 'good' | 'bad' | 'brand'; sub?: ReactNode }) {
  const color = { ink: 'text-ink', good: 'text-good', bad: 'text-bad', brand: 'text-brand' }[tone];
  return (
    <div>
      <div className="text-xs font-medium text-muted">{label}</div>
      <div className={`mt-0.5 text-2xl font-extrabold tabular-nums tracking-tight ${color}`}>{value}</div>
      {sub}
    </div>
  );
}
