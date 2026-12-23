import type { DataGridFilters, DataGridFilterValue, NumberRangeValue } from '../../lib/types/dataGridFilter';
import dayjs from 'dayjs';
import { toDateOnly, toDayEndIso, toDayStartIso } from '@kasimpasaoglu/react-inputs/internal';
import {
   dataGridPageSizes,
   type DataGridColumn,
   type DataGridColumnFilter,
   type DataGridPaginationState,
   type DataGridRow,
   type DataGridSort,
} from './types';

/**
 * URL form of the grid state and helpers for the route `validateSearch`. The grid does not know where its state lives;
 * with these, list pages keep page, page size, sorting and filters in the URL.
 *
 * Defaults are NOT filled in or written to the URL: routers that match links including the search (e.g. `matchRoute`)
 * would lose page title and menu highlight on `?page=2` if `validateSearch` returned `page: 1`.
 * `dataGridStateFromSearch` applies the defaults.
 *
 * Filters use one `f.<columnId>` key per column (no clash with `page`, `sort`, …): text and single choice as plain value,
 * multiple choice as array, boolean `true` / `false`, date range as local days `2026-01-01..2026-01-31` (one end may be
 * empty: `2026-01-01..`), number range with both ends `20..80`.
 */
export type DataGridSearch = {
   /** 1-based; not written on the first page. */
   page?: number;
   /** Not written for the default size (the first of `pageSizes`). */
   pageSize?: number;
   /** Id of the sorted column. */
   sort?: string;
   /** Written only for descending; absent with `sort` means ascending. */
   dir?: 'desc';
} & { [key: `f.${string}`]: string | string[] | boolean | undefined };

type FilterSearchValue = string | string[] | boolean;

const filterKey = (columnId: string): `f.${string}` => `f.${columnId}`;

/** Single URL value as text (a router may read number-like text as a number). */
const toText = (value: unknown) => {
   if (typeof value === 'string') return value.trim();
   if (typeof value === 'number' || typeof value === 'boolean') return String(value);
   return '';
};

const isLocalDay = (value: string) => dayjs(value).format('YYYY-MM-DD') === value;

/** `2026-01-01..2026-01-31`; either end may be empty, not both. */
const parseDayRange = (value: string): [string, string] | undefined => {
   const match = /^(\d{4}-\d{2}-\d{2})?\.\.(\d{4}-\d{2}-\d{2})?$/.exec(value);
   if (!match) return undefined;
   const start = match[1] ?? '';
   const end = match[2] ?? '';
   if (start === '' && end === '') return undefined;
   if ((start !== '' && !isLocalDay(start)) || (end !== '' && !isLocalDay(end))) return undefined;
   return [start, end];
};

/** `20..80`: integers, within the column limits and ordered; the full range is no filter. */
const parseNumberRange = (bounds: NumberRangeValue, value: string): NumberRangeValue | undefined => {
   const match = /^(-?\d+)\.\.(-?\d+)$/.exec(value);
   if (!match) return undefined;
   const min = Number(match[1]);
   const max = Number(match[2]);
   if (min < bounds.min || max > bounds.max || min > max) return undefined;
   if (min === bounds.min && max === bounds.max) return undefined;
   return { min, max };
};

const isValidOption = <TRow extends DataGridRow>(filter: DataGridColumnFilter<TRow>, value: string) => {
   if (value === '') return false;
   if (filter.type !== 'select' && filter.type !== 'multiSelect') return true;
   return filter.isValidValue?.(value) ?? true;
};

/** Validates a raw URL value against the filter type of the column; `undefined` if invalid. */
const parseFilterSearchValue = <TRow extends DataGridRow>(
   filter: DataGridColumnFilter<TRow>,
   raw: unknown,
): FilterSearchValue | undefined => {
   if (filter.type === 'boolean') {
      if (typeof raw === 'boolean') return raw;
      return undefined;
   }
   if (filter.type === 'multiSelect') {
      let items: unknown[] = [raw];
      if (Array.isArray(raw)) items = raw;
      const values = [...new Set(items.map(toText).filter((value) => isValidOption(filter, value)))];
      if (values.length === 0) return undefined;
      return values;
   }
   const text = toText(raw);
   if (filter.type === 'dateRange') {
      if (!parseDayRange(text)) return undefined;
      return text;
   }
   if (filter.type === 'numberRange') {
      if (!parseNumberRange(filter, text)) return undefined;
      return text;
   }
   if (!isValidOption(filter, text)) return undefined;
   return text;
};

/** URL value → filter value (local days of a date range become UTC ISO start / end of day). */
const toFilterValue = <TRow extends DataGridRow>(
   filter: DataGridColumnFilter<TRow>,
   value: FilterSearchValue,
): DataGridFilterValue | undefined => {
   if (filter.type === 'numberRange') {
      if (typeof value !== 'string') return undefined;
      return parseNumberRange(filter, value);
   }
   if (filter.type !== 'dateRange') return value;
   if (typeof value !== 'string') return undefined;
   const range = parseDayRange(value);
   if (!range) return undefined;
   const [start, end] = range;
   let startDate: string | null = null;
   let endDate: string | null = null;
   if (start !== '') startDate = toDayStartIso(start);
   if (end !== '') endDate = toDayEndIso(end);
   return { startDate, endDate };
};

/** Filter value → URL value; `undefined` if empty. */
const toFilterSearchValue = <TRow extends DataGridRow>(filter: DataGridColumnFilter<TRow>, value: DataGridFilterValue | undefined) => {
   if (value === undefined) return undefined;
   if (filter.type === 'numberRange') {
      if (typeof value !== 'object' || Array.isArray(value) || !('min' in value)) return undefined;
      return parseFilterSearchValue(filter, `${value.min}..${value.max}`);
   }
   if (filter.type !== 'dateRange') return parseFilterSearchValue(filter, value);
   if (typeof value !== 'object' || Array.isArray(value) || !('startDate' in value)) return undefined;
   let start = '';
   let end = '';
   if (value.startDate) start = toDateOnly(value.startDate);
   if (value.endDate) end = toDateOnly(value.endDate);
   if (start === '' && end === '') return undefined;
   return `${start}..${end}`;
};

const filterColumns = <TRow extends DataGridRow>(columns: readonly DataGridColumn<TRow>[]) =>
   columns.flatMap((column) => {
      if (!column.filter) return [];
      return [{ id: column.id, filter: column.filter }];
   });

/**
 * For the route `validateSearch`: invalid or unknown values are silently dropped. The page is an integer above 1, the size
 * one of `pageSizes` (not the default), sorting needs a sortable column and `asc` / `desc` (ascending without a direction).
 * A filter is accepted only on a column with `filter` and in the shape of its type (choices also pass `isValidValue`).
 */
export const parseDataGridSearch = <TRow extends DataGridRow>(
   search: Record<string, unknown>,
   columns: readonly DataGridColumn<TRow>[],
   pageSizes = dataGridPageSizes,
): DataGridSearch => {
   const { page, pageSize, sort, dir } = search;
   const result: DataGridSearch = {};
   if (typeof page === 'number' && Number.isInteger(page) && page > 1) result.page = page;
   if (typeof pageSize === 'number' && pageSizes.includes(pageSize) && pageSize !== pageSizes[0]) result.pageSize = pageSize;
   const sortable = columns.some((column) => column.id === sort && column.sortable !== false);
   if (typeof sort === 'string' && sortable && (dir === undefined || dir === 'asc' || dir === 'desc')) {
      result.sort = sort;
      if (dir === 'desc') result.dir = 'desc';
   }
   for (const { id, filter } of filterColumns(columns)) {
      const value = parseFilterSearchValue(filter, search[filterKey(id)]);
      if (value !== undefined) result[filterKey(id)] = value;
   }
   return result;
};

/** Controlled grid state from the URL; defaults are applied here. */
export const dataGridStateFromSearch = <TRow extends DataGridRow>(
   search: DataGridSearch,
   columns: readonly DataGridColumn<TRow>[],
   pageSizes = dataGridPageSizes,
): { sorting: DataGridSort | null; pagination: DataGridPaginationState; filters: DataGridFilters } => {
   let sorting: DataGridSort | null = null;
   if (search.sort) sorting = { id: search.sort, desc: search.dir === 'desc' };
   const filters: Record<string, DataGridFilterValue> = {};
   for (const { id, filter } of filterColumns(columns)) {
      const raw = search[filterKey(id)];
      if (raw === undefined) continue;
      const value = toFilterValue(filter, raw);
      if (value !== undefined) filters[id] = value;
   }
   return {
      sorting,
      pagination: { pageIndex: (search.page ?? 1) - 1, pageSize: search.pageSize ?? pageSizes[0]! },
      filters,
   };
};

/** `onSortingChange` → URL. Sorting goes back to the first page. Spread the result over the current search. */
const sortingToSearch = (sorting: DataGridSort | null): DataGridSearch => {
   const search: DataGridSearch = { sort: undefined, dir: undefined, page: undefined };
   if (sorting) search.sort = sorting.id;
   if (sorting?.desc) search.dir = 'desc';
   return search;
};

/** `onPaginationChange` → URL. Defaults (first page, default size) are not written. */
const paginationToSearch = ({ pageIndex, pageSize }: DataGridPaginationState, pageSizes: readonly number[]): DataGridSearch => {
   const search: DataGridSearch = { page: undefined, pageSize: undefined };
   if (pageIndex > 0) search.page = pageIndex + 1;
   if (pageSize !== pageSizes[0]) search.pageSize = pageSize;
   return search;
};

/** `onFiltersChange` → URL. The key of a removed filter is cleared; filtering goes back to the first page. */
export const filtersToSearch = <TRow extends DataGridRow>(
   filters: DataGridFilters,
   columns: readonly DataGridColumn<TRow>[],
): DataGridSearch => {
   const search: DataGridSearch = { page: undefined };
   for (const { id, filter } of filterColumns(columns)) search[filterKey(id)] = toFilterSearchValue(filter, filters[id]);
   return search;
};

/** URL writer: spread `next` over the current search (`{ ...prev, ...next }`). */
type DataGridSearchWriter = (next: DataGridSearch, options: { replace: boolean }) => void;

/**
 * Connects the change props of the grid to URL writes. Page, size and sorting push a history entry (Back returns to the
 * previous state), filters use `replace` so they do not fill the history. Sorting, size and filter changes go back to the
 * first page; each change is a single write.
 */
export const dataGridSearchHandlers = <TRow extends DataGridRow>(
   columns: readonly DataGridColumn<TRow>[],
   write: DataGridSearchWriter,
   pageSizes = dataGridPageSizes,
) => ({
   onSortingChange: (sorting: DataGridSort | null) => write(sortingToSearch(sorting), { replace: false }),
   onPaginationChange: (pagination: DataGridPaginationState) => write(paginationToSearch(pagination, pageSizes), { replace: false }),
   onFiltersChange: (filters: DataGridFilters) => write(filtersToSearch(filters, columns), { replace: true }),
});
