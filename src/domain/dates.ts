// TIME-03: date-only helpers. ISODate strings are converted through UTC
// milliseconds (no DST in UTC), never through a local Date at midnight.
import { config } from '../config';

export type ISODate = string;
export type ISODateTime = string;

const MS_PER_DAY = 86_400_000;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parts(date: ISODate): [number, number, number] {
  const m = ISO_DATE_RE.exec(date);
  if (!m) throw new Error(`Invalid ISODate: ${date}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function toUtcMs(date: ISODate): number {
  const [y, mo, d] = parts(date);
  return Date.UTC(y, mo - 1, d);
}

function pad(n: number, width: number): string {
  return String(n).padStart(width, '0');
}

function fromUtcMs(ms: number): ISODate {
  const dt = new Date(ms);
  return `${pad(dt.getUTCFullYear(), 4)}-${pad(dt.getUTCMonth() + 1, 2)}-${pad(dt.getUTCDate(), 2)}`;
}

export function isValidISODate(value: string): boolean {
  const m = ISO_DATE_RE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

export function addDays(date: ISODate, days: number): ISODate {
  return fromUtcMs(toUtcMs(date) + days * MS_PER_DAY);
}

/** Whole days from `b` to `a` (a − b). */
export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((toUtcMs(a) - toUtcMs(b)) / MS_PER_DAY);
}

export function compareISODate(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function isBefore(a: ISODate, b: ISODate): boolean {
  return a < b;
}

export function isAfter(a: ISODate, b: ISODate): boolean {
  return a > b;
}

/** 0 = Sunday … 6 = Saturday, like Date#getDay. */
export function dayOfWeek(date: ISODate): number {
  return new Date(toUtcMs(date)).getUTCDay();
}

/** TIME-04: the first day (Monday) of the week containing `date`. */
export function weekStart(date: ISODate): ISODate {
  const offset = (dayOfWeek(date) - config.weekStartsOn + 7) % 7;
  return addDays(date, -offset);
}

export function weekDays(start: ISODate): ISODate[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function isInWeek(date: ISODate, start: ISODate): boolean {
  const d = diffDays(date, start);
  return d >= 0 && d < 7;
}

/** TIME-05: the local calendar date of `now`. */
export function toISODate(now: Date): ISODate {
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1, 2)}-${pad(now.getDate(), 2)}`;
}

/** Local wall-clock minutes after midnight (0–1439). */
export function minuteOfDay(now: Date): number {
  return now.getHours() * 60 + now.getMinutes();
}

/** DATA-14: `?week=` value → Monday of that week; missing or invalid → current week. */
export function parseWeekParam(value: string | null | undefined, now: Date): ISODate {
  if (value && isValidISODate(value)) return weekStart(value);
  return weekStart(toISODate(now));
}
