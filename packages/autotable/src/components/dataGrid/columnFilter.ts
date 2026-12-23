import type { DataGridFilterValue } from '../../lib/types/dataGridFilter';
import { foldSearchText } from '@kasimpasaoglu/react-inputs/internal';
import dayjs from 'dayjs';
import { en, type DataGridLocale } from '../../lib/locale';
import type { DataGridColumn, DataGridColumnFilter, DataGridRow } from './types';

/** Column filter matching of `client` mode, used by the grid (`tanstack.ts`). Does not depend on TanStack. */

/** Plain text of a column without `cell`; the text filter searches this too. */
export const toCellText = (value: unknown, locale: DataGridLocale = en): string => {
   if (value === null || value === undefined) return '';
   if (typeof value === 'string') return value;
   if (typeof value === 'number' || typeof value === 'bigint') return String(value);
   if (value === true) return locale.grid.yes;
   if (value === false) return locale.grid.no;
   if (Array.isArray(value)) return value.map((item) => toCellText(item, locale)).filter(Boolean).join(', ');
   return '';
};

/** Values compared by choice filters: an array field matches by any of its items. */
const toCellValues = (value: unknown): string[] => {
   if (value === null || value === undefined) return [];
   if (Array.isArray(value)) return value.map(String);
   return [String(value)];
};

const toTime = (value: unknown) => {
   if (typeof value !== 'string' && typeof value !== 'number' && !(value instanceof Date)) return undefined;
   const time = dayjs(value).valueOf();
   if (Number.isNaN(time)) return undefined;
   return time;
};

/** Matching by filter type. A number range end at the column limit is open (`≥` / `≤`): values beyond it match too. */
const matchesFilter = <TRow extends DataGridRow>(
   filter: DataGridColumnFilter<TRow>,
   cellValue: unknown,
   filterValue: DataGridFilterValue,
   locale: DataGridLocale,
): boolean => {
   const { type } = filter;
   if (type === 'text')
      return typeof filterValue === 'string' && foldSearchText(toCellText(cellValue, locale)).includes(foldSearchText(filterValue));
   if (type === 'select') return typeof filterValue === 'string' && toCellValues(cellValue).includes(filterValue);
   if (type === 'multiSelect') return Array.isArray(filterValue) && toCellValues(cellValue).some((value) => filterValue.includes(value));
   if (type === 'boolean') return cellValue === filterValue;
   if (typeof filterValue !== 'object' || Array.isArray(filterValue)) return false;
   if ('min' in filterValue) {
      if (filter.type !== 'numberRange' || typeof cellValue !== 'number') return false;
      const aboveMin = filterValue.min === filter.min || cellValue >= filterValue.min;
      const belowMax = filterValue.max === filter.max || cellValue <= filterValue.max;
      return aboveMin && belowMax;
   }
   const time = toTime(cellValue);
   if (time === undefined) return false;
   const start = toTime(filterValue.startDate);
   const end = toTime(filterValue.endDate);
   return (start === undefined || time >= start) && (end === undefined || time <= end);
};

/** Value of a column: from `accessor` if given, otherwise `row[id]`. */
export const readColumnValue = <TRow extends DataGridRow>(column: DataGridColumn<TRow>, row: TRow): unknown => {
   if (column.accessor) return column.accessor(row);
   return row[column.id];
};

/** Whether the row passes the column filter; a column without one passes all, `match` overrides the rule of the type. */
export const columnFilterMatches = <TRow extends DataGridRow>(
   column: DataGridColumn<TRow>,
   row: TRow,
   value: DataGridFilterValue,
   locale: DataGridLocale = en,
) => {
   if (!column.filter) return true;
   if (column.filter.match) return column.filter.match(row, value);
   return matchesFilter(column.filter, readColumnValue(column, row), value, locale);
};
