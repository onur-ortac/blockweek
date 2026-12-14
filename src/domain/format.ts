// Section 14: 24-hour formatting in the active language (FMT-01, FMT-02, I18N-05).
import { format } from 'date-fns';
import { enGB, tr } from 'date-fns/locale';
import { activeLanguage, t, type Lang } from '../i18n/core';
import { addDays, type ISODate } from './dates';
import type { ScheduleEntry } from './schema';

/** Noon avoids any DST edge when a date is only being formatted, never calculated. */
function noon(date: ISODate): Date {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 12);
}

const LOCALES = { en: enGB, tr } as const;

const fmt = (date: ISODate, pattern: string, lang: Lang = activeLanguage()) =>
  format(noon(date), pattern, { locale: LOCALES[lang] });

/** `Mon 19 Oct` */
export function formatDayLabel(date: ISODate): string {
  return fmt(date, 'EEE d MMM');
}

/** CAL-01: day header parts, `{ weekday: 'Mon', day: '19' }` (the month is in the week range). */
export function formatDayHeader(date: ISODate): { weekday: string; day: string } {
  return { weekday: fmt(date, 'EEE'), day: fmt(date, 'd') };
}

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Minutes after midnight → `14:05`; 1440 → `24:00`. */
export function formatMinute(minute: number): string {
  return `${pad2(Math.floor(minute / 60))}:${pad2(minute % 60)}`;
}

/** `14:00–15:00` */
export function formatTimeRange(startMinute: number, duration: number): string {
  return `${formatMinute(startMinute)}–${formatMinute(startMinute + duration)}`;
}

/** `15m`, `1h`, `1h 30m`; Turkish `15 dk`, `1 sa`, `1 sa 30 dk` (I18N-05). */
export function formatDuration(minutes: number, lang: Lang = activeLanguage()): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const [hu, mu] = lang === 'tr' ? [' sa', ' dk'] : ['h', 'm'];
  if (h === 0) return `${m}${mu}`;
  return m === 0 ? `${h}${hu}` : `${h}${hu} ${m}${mu}`;
}

/** `19–25 Oct 2026`, `28 Sep – 4 Oct 2026`, `28 Dec 2026 – 3 Jan 2027` */
export function formatWeekRange(weekStartDate: ISODate): string {
  const end = addDays(weekStartDate, 6);
  if (weekStartDate.slice(0, 4) !== end.slice(0, 4)) {
    return `${fmt(weekStartDate, 'd MMM yyyy')} – ${fmt(end, 'd MMM yyyy')}`;
  }
  if (weekStartDate.slice(5, 7) !== end.slice(5, 7)) {
    return `${fmt(weekStartDate, 'd MMM')} – ${fmt(end, 'd MMM yyyy')}`;
  }
  return `${fmt(weekStartDate, 'd')}–${fmt(end, 'd MMM yyyy')}`;
}

/** RESP-03: the range without the year, for a narrow top bar: `7–13 Dec`. */
export function formatWeekRangeShort(weekStartDate: ISODate): string {
  const end = addDays(weekStartDate, 6);
  if (weekStartDate.slice(5, 7) !== end.slice(5, 7)) {
    return `${fmt(weekStartDate, 'd MMM')} – ${fmt(end, 'd MMM')}`;
  }
  return `${fmt(weekStartDate, 'd')}–${fmt(end, 'd MMM')}`;
}

/** LIST-07: `Mon 19 Oct · 14:00–15:00`, `Mon 19 Oct · All day` or `Unscheduled` (SUB-02). */
export function formatEntryLabel(entry: Pick<ScheduleEntry, 'date' | 'startMinute' | 'duration'>) {
  if (entry.date === null) return t('entry.unscheduled');
  const when =
    entry.startMinute === null
      ? t('entry.allDay')
      : formatTimeRange(entry.startMinute, entry.duration);
  return `${formatDayLabel(entry.date)} · ${when}`;
}

/** LIST-24: `HW1 · Mon 19 Oct · 14:00–15:00`; without a label, as formatEntryLabel. */
export function formatSubRowLabel(
  entry: Pick<ScheduleEntry, 'date' | 'startMinute' | 'duration' | 'label'>,
): string {
  const when = formatEntryLabel(entry);
  return entry.label === null ? when : `${entry.label} · ${when}`;
}
