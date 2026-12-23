import dayjs, { type Dayjs } from 'dayjs';

/** The local calendar day as `YYYY-MM-DD`. */
export const toDateOnly = (date: Date | string): string => dayjs(date).format('YYYY-MM-DD');

/** Start / end of the local day as a UTC ISO string: the bounds of a date range filter. */
export const toDayStartIso = (date: Dayjs | string) => dayjs(date).startOf('day').toISOString();
export const toDayEndIso = (date: Dayjs | string) => dayjs(date).endOf('day').toISOString();
