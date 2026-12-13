// MOB-04: the day last shown on the phone calendar, the default day for Schedule…
// Transient, not persisted.
import type { ISODate } from '../../domain/dates';

let lastShown: ISODate | null = null;

export const setLastPhoneDay = (date: ISODate) => {
  lastShown = date;
};
export const lastPhoneDay = (): ISODate | null => lastShown;
