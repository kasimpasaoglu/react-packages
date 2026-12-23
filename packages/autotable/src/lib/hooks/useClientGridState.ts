import { dataGridStateFromSearch, filtersToSearch, parseDataGridSearch } from '../../components/dataGrid/searchParams';
import {
   defaultDataGridPageSize,
   type DataGridColumn,
   type DataGridPaginationState,
   type DataGridRow,
   type DataGridSort,
} from '../../components/dataGrid/types';
import type { DataGridFilters } from '../types/dataGridFilter';
import { useState } from 'react';
import { useDataGridConfig } from '../config';

const noFilters: DataGridFilters = {};

/**
 * Saving filters in localStorage: `key` names the entry (add the user id to keep it per user), `columns` are those whose
 * filter is saved; others are not.
 */
type PersistedFilters<TRow extends DataGridRow> = { key: string; columns: readonly DataGridColumn<TRow>[] };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Saved filters; `null` if there is no entry, it cannot be read or no valid filter is left. Stored in URL form and validated
 * like a URL (`parseDataGridSearch`): unknown columns, wrong types and missing options are dropped.
 */
const readFilters = <TRow extends DataGridRow>(storageKey: string, columns: readonly DataGridColumn<TRow>[]): DataGridFilters | null => {
   try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return null;
      const stored: unknown = JSON.parse(raw);
      if (!isRecord(stored)) return null;
      const { filters } = dataGridStateFromSearch(parseDataGridSearch(stored, columns), columns);
      if (Object.keys(filters).length === 0) return null;
      return filters;
   } catch {
      return null;
   }
};

const writeFilters = <TRow extends DataGridRow>(
   storageKey: string,
   columns: readonly DataGridColumn<TRow>[],
   filters: DataGridFilters,
) => {
   try {
      localStorage.setItem(storageKey, JSON.stringify(filtersToSearch(filters, columns)));
   } catch {
      // Storage disabled or full: the filter lasts for this session only.
   }
};

type ClientGridStateOptions<TRow extends DataGridRow> = {
   /** Sorting when the grid opens. Read on the first render only, like the other options. */
   initialSorting?: DataGridSort | null;
   /** Filters when the grid opens; saved filters (`persist`) win over them. */
   initialFilters?: DataGridFilters;
   pageSize?: number;
   persist?: PersistedFilters<TRow>;
};

/**
 * Sorting, filter and page state of a `client` mode grid that is not kept in the URL (dialogs, several grids on one
 * route); spread the result onto the grid. Changing the sorting or a filter goes back to the first page. The state is
 * lost on unmount, except filters saved with `persist`: they are written on every change and read on the first render.
 */
export const useClientGridState = <TRow extends DataGridRow>({
   initialSorting = null,
   initialFilters = noFilters,
   pageSize = defaultDataGridPageSize,
   persist,
}: ClientGridStateOptions<TRow> = {}) => {
   const { storagePrefix } = useDataGridConfig();
   const storageKey = `${storagePrefix}:gridFilters:${persist?.key}`;
   const [sorting, setSorting] = useState<DataGridSort | null>(initialSorting);
   const [filters, setFilters] = useState(() => {
      if (!persist) return initialFilters;
      return readFilters(storageKey, persist.columns) ?? initialFilters;
   });
   const [pagination, setPagination] = useState<DataGridPaginationState>({ pageIndex: 0, pageSize });

   const toFirstPage = () => setPagination((current) => ({ ...current, pageIndex: 0 }));

   const onSortingChange = (next: DataGridSort | null) => {
      setSorting(next);
      toFirstPage();
   };

   const onFiltersChange = (next: DataGridFilters) => {
      setFilters(next);
      if (persist) writeFilters(storageKey, persist.columns, next);
      toFirstPage();
   };

   return { sorting, onSortingChange, filters, onFiltersChange, pagination, onPaginationChange: setPagination };
};
