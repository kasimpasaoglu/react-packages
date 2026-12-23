import { useState } from 'react';
import { defaultDataGridPageSize, type DataGridCursorPagination, type DataGridSort } from '../../components/dataGrid/types';
import type { DataGridFilters } from '../types/dataGridFilter';

type CursorGridStateOptions = {
   /** Read on the first render only, like the other options. */
   initialSorting?: DataGridSort | null;
   initialFilters?: DataGridFilters;
   pageSize?: number;
};

const noFilters: DataGridFilters = {};

/**
 * Sorting, filter and page state of a `cursor` mode grid; spread the result onto the grid. A cursor is only valid for the
 * sorting and filters it was created with, so changing either goes back to the first page.
 */
export const useCursorGridState = ({
   initialSorting = null,
   initialFilters = noFilters,
   pageSize = defaultDataGridPageSize,
}: CursorGridStateOptions = {}) => {
   const [sorting, setSorting] = useState(initialSorting);
   const [filters, setFilters] = useState(initialFilters);
   const [pagination, setPagination] = useState<DataGridCursorPagination>({ pageSize });

   const toFirstPage = () => setPagination((current) => ({ pageSize: current.pageSize }));

   const onSortingChange = (next: DataGridSort | null) => {
      setSorting(next);
      toFirstPage();
   };

   const onFiltersChange = (next: DataGridFilters) => {
      setFilters(next);
      toFirstPage();
   };

   return { sorting, onSortingChange, filters, onFiltersChange, pagination, onPaginationChange: setPagination };
};
