// I18N-01…03: a small typed translation module, no library. Pure: no React.
import { config } from '../config';
import { en } from './en';
import { tr } from './tr';

export type Lang = 'en' | 'tr';
export const LANGUAGES: readonly Lang[] = ['en', 'tr'];

/** I18N-02: a plural entry, chosen with `Intl.PluralRules` on `{count}`. */
export interface Plural {
  one: string;
  other: string;
}
type Entry = string | Plural;
type Shape<T> = { [K in keyof T]: T[K] extends string ? string : Plural };
/** The shape every language file must have: exactly the keys of en.ts. */
export type Messages = Shape<typeof en>;
export type MessageKey = keyof Messages;
export type Params = Record<string, string | number>;

const catalogs: Record<Lang, Messages> = { en, tr };

/** I18N-03: stored choice, else the first `tr`/`en` browser language, else English. */
export function resolveLanguage(
  stored: Lang | null,
  browserLanguages: readonly string[] | undefined,
): Lang {
  if (stored) return stored;
  for (const tag of browserLanguages ?? []) {
    const primary = tag.toLowerCase().split('-')[0];
    if (primary === 'tr' || primary === 'en') return primary;
  }
  return 'en';
}

/** I18N-02: `{name}` placeholders; unknown names stay as written. */
export function interpolate(text: string, params: Params = {}): string {
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? formatParam(params[name]!) : match,
  );
}

function formatParam(value: string | number): string {
  return typeof value === 'number' ? String(value) : value;
}

const pluralRules = new Map<Lang, Intl.PluralRules>();
export function pluralForm(lang: Lang, count: number): keyof Plural {
  let rules = pluralRules.get(lang);
  if (!rules) pluralRules.set(lang, (rules = new Intl.PluralRules(lang)));
  return rules.select(count) === 'one' ? 'one' : 'other';
}

export function translate(lang: Lang, key: MessageKey, params?: Params): string {
  const entry: Entry = catalogs[lang][key] ?? en[key];
  if (typeof entry === 'string') return interpolate(entry, params);
  const count = Number(params?.count ?? 0);
  return interpolate(entry[pluralForm(lang, count)], params);
}

let active: Lang = 'en';
/** The language on screen; set by the app root (I18N-03). */
export function activeLanguage(): Lang {
  return active;
}
export function setActiveLanguage(lang: Lang) {
  active = lang;
}

/** Translates into the active language. */
export function t(key: MessageKey, params?: Params): string {
  return translate(active, key, params);
}
export type T = typeof t;

/** I18N-05: `65 %` in English (the FMT-02 look), `%65` in Turkish. */
export function formatPercent(value: number, lang: Lang = active): string {
  const n = new Intl.NumberFormat(dateInputLang(lang), {
    maximumFractionDigits: 0,
  }).format(value);
  return lang === 'tr' ? `%${n}` : `${n} %`;
}

/** I18N-05: Turkish dotted/dotless i. */
export function upper(text: string, lang: Lang = active): string {
  return text.toLocaleUpperCase(lang);
}

/** The `lang` of native date inputs, so they show day-month order in both languages. */
export function dateInputLang(lang: Lang = active): string {
  return lang === 'tr' ? 'tr-TR' : config.locale;
}
