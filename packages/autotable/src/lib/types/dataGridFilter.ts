import type { DateRangeValue } from '@kasimpasaoglu/react-inputs';

/** Type of a column filter; decides the input and the value shape. */
export type DataGridFilterType = 'text' | 'select' | 'multiSelect' | 'dateRange' | 'numberRange' | 'boolean';

/** Value of a number range filter, both ends inclusive. The full range of the column is no filter and is not kept. */
export type NumberRangeValue = { min: number; max: number };

/**
 * Filter value, shaped by the filter type: `text` and `select` → `string`, `multiSelect` → `string[]`, `dateRange` → range
 * (UTC ISO ends, one may be empty), `numberRange` → `{ min, max }`, `boolean` → `boolean`. Empty values are not kept: empty
 * text or array, a date range without ends or a full number range removes the filter.
 */
export type DataGridFilterValue = string | string[] | boolean | DateRangeValue | NumberRangeValue;

/** Active filters by column id. Keep the reference stable (e.g. derived from the URL), not a new object per render. */
export type DataGridFilters = Readonly<Record<string, DataGridFilterValue>>;
