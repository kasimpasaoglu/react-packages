import dayjs, { type Dayjs } from 'dayjs';
import type { DateFormat } from '../../../lib/locale';

// `-` separates the two ends of the range, so inside a date only `.` and `/` (or nothing) are separators.
const DAY_OR_MONTH_FIRST = /^(\d{1,2})[./](\d{1,2})[./](\d{2}|\d{4})$/;
const DAY_OR_MONTH_FIRST_COMPACT = /^(\d{2})(\d{2})(\d{2}|\d{4})$/;
const YEAR_FIRST = /^(\d{2}|\d{4})[./](\d{1,2})[./](\d{1,2})$/;
const YEAR_FIRST_COMPACT = /^(\d{2}|\d{4})(\d{2})(\d{2})$/;

/** Without a maximum date the year list of the calendar goes this far. */
export const DEFAULT_END_YEARS = 30;

export const toDayjs = (value: string | null | undefined): Dayjs | null => {
   if (!value) return null;
   const d = dayjs(value);
   if (!d.isValid()) return null;
   return d;
};

export const validOrUndefined = (d: Dayjs | undefined): Dayjs | undefined => {
   if (!d?.isValid()) return undefined;
   return d;
};

/** A two-digit year gives two candidates: 20yy, then 19yy. A day that does not exist (31/02) gives none. */
const buildCandidates = (yearText: string, monthText: string, dayText: string): Dayjs[] => {
   const day = Number(dayText);
   const month = Number(monthText) - 1;
   let years = [Number(yearText)];
   if (yearText.length === 2) years = [2000 + Number(yearText), 1900 + Number(yearText)];

   const candidates: Dayjs[] = [];
   for (const year of years) {
      if (year < 1900) continue;
      const date = new Date(year, month, day);
      // `new Date` silently rolls over (31/02 → 03/03).
      if (date.getDate() !== day || date.getMonth() !== month) continue;
      candidates.push(dayjs(date));
   }
   return candidates;
};

const parseDate = (text: string, format: DateFormat): Dayjs[] => {
   const trimmed = text.trim();
   if (format.startsWith('YYYY')) {
      const match = YEAR_FIRST.exec(trimmed) ?? YEAR_FIRST_COMPACT.exec(trimmed);
      if (!match) return [];
      return buildCandidates(match[1]!, match[2]!, match[3]!);
   }
   const match = DAY_OR_MONTH_FIRST.exec(trimmed) ?? DAY_OR_MONTH_FIRST_COMPACT.exec(trimmed);
   if (!match) return [];
   if (format.startsWith('MM')) return buildCandidates(match[3]!, match[1]!, match[2]!);
   return buildCandidates(match[3]!, match[2]!, match[1]!);
};

/**
 * Parses a typed date range in the order of `format`: `24.09.2026 - 25.09.2026`, `24/9/26-25/9/26`, `24092026`. A single
 * date is a one-day range. `null` if an end is not a date or there are more than two parts. The caller picks the
 * candidate that fits its minimum and maximum.
 */
export const parseRangeInput = (text: string, format: DateFormat): { from: Dayjs[]; to: Dayjs[] } | null => {
   // Dashes in pasted text also separate the ends.
   const parts = text.replace(/[–—]/g, '-').split('-');
   if (parts.length > 2) return null;

   const from = parseDate(parts[0]!, format);
   let to = from;
   if (parts[1] !== undefined) to = parseDate(parts[1], format);
   if (from.length === 0 || to.length === 0) return null;
   return { from, to };
};
