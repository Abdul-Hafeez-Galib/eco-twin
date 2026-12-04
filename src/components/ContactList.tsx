import { Phone } from 'lucide-react';
import { useI18n } from '../i18n/useI18n';
import { CONTACTS } from '../lib/contacts';

/** Tap-to-call list; `only` limits it to some numbers (used on the report form). */
export function ContactList({ only }: { only?: string[] }) {
  const { t } = useI18n();
  const list = only ? only.flatMap((tel) => CONTACTS.filter((c) => c.tel === tel)) : CONTACTS; // keep the order asked for
  return (
    <ul className="mt-3 divide-y divide-line">
      {list.map((c) => (
        <li key={c.tel}>
          <a href={`tel:${c.tel}`} className="flex items-center gap-3 py-2.5 hover:text-brand">
            <span
              dir="ltr"
              className={`min-w-[5.5rem] rounded-lg px-2 py-1 text-center text-sm font-extrabold tabular-nums ${c.urgent ? 'bg-bad/10 text-bad' : 'bg-brand-soft text-brand'}`}
            >
              {c.shown}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{t(c.name)}</span>
              <span className="block text-xs leading-snug text-muted">{t(c.use)}</span>
            </span>
            <Phone className="size-4 shrink-0 text-muted" />
          </a>
        </li>
      ))}
    </ul>
  );
}
