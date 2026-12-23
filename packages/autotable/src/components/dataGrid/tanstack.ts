import type { DataGridFilters, DataGridFilterValue } from '../../lib/types/dataGridFilter';
import {
   columnFilteringFeature,
   columnOrderingFeature,
   columnSizingFeature,
   columnVisibilityFeature,
   constructSortFn,
   createFilteredRowModel,
   createPaginatedRowModel,
   createSortedRowModel,
   flexRender,
   functionalUpdate,
   metaHelper,
   rowPaginationFeature,
   rowSortingFeature,
   tableFeatures,
   useTable,
   type ColumnDef,
   type ColumnFiltersState,
   type ColumnOrderState,
   type ColumnSizingState,
   type ColumnVisibilityState,
   type PaginationState,
   type SortingState,
} from '@tanstack/react-table';
import type { ReactNode } from 'react';
import type { DataGridLocale } from '../../lib/locale';
import { columnFilterMatches, readColumnValue, toCellText } from './columnFilter';
import {
   dataGridColumnWidthLimits,
   defaultDataGridColumnWidth,
   type DataGridColumn,
   type DataGridColumnWidths,
   type DataGridMode,
   type DataGridPaginationState,
   type DataGridRow,
   type DataGridSort,
} from './types';

/**
 * The only contact with TanStack Table v9. Turns grid columns into TanStack column definitions, builds the table and hands
 * `DataGrid` a plain view model, so a version upgrade touches this file only. Features loaded: column filtering, sorting,
 * pagination, visibility, order and sizing. Drag logic of the resize handle is in the grid (`columnResizingFeature` is not
 * loaded); the table only clamps the controlled width to the limits.
 */

type DataGridColumnMeta = Pick<DataGridColumn<DataGridRow>, 'width' | 'align' | 'grow'>;

/** Ascending comparison in language order; the table reverses it; empty values never reach it (`sortUndefined`). */
const createSortFn = (localeCode: string) => {
   const collator = new Intl.Collator(localeCode, { numeric: true, sensitivity: 'base' });
   return constructSortFn({
      sort: (a: unknown, b: unknown) => {
         if (typeof a === 'number' && typeof b === 'number') return a - b;
         return collator.compare(String(a), String(b));
      },
   });
};

const gridFeatures = tableFeatures({
   columnFilteringFeature,
   filteredRowModel: createFilteredRowModel(),
   rowSortingFeature,
   sortedRowModel: createSortedRowModel(),
   rowPaginationFeature,
   paginatedRowModel: createPaginatedRowModel(),
   columnVisibilityFeature,
   columnOrderingFeature,
   columnSizingFeature,
   columnMeta: metaHelper<DataGridColumnMeta>(),
});

type GridColumnDef<TRow extends DataGridRow> = ColumnDef<typeof gridFeatures, TRow>;

// Filter matching and plain cell text are in `columnFilter.ts`, so they can be used outside the grid too.

const toColumnDef = <TRow extends DataGridRow>(
   column: DataGridColumn<TRow>,
   locale: DataGridLocale,
   sortFn: ReturnType<typeof createSortFn>,
): GridColumnDef<TRow> => {
   const { id, header, cell, width, align, grow, sortable = true, filter } = column;
   const read = (row: TRow) => readColumnValue(column, row);
   const render = cell ?? ((row: TRow) => toCellText(read(row), locale));
   const matches = (row: TRow, value: DataGridFilterValue) => columnFilterMatches(column, row, value, locale);
   return {
      id,
      header,
      // `null` → `undefined`: with `sortUndefined: 'last'` empty values go last in both directions.
      accessorFn: (row) => read(row) ?? undefined,
      cell: (context) => render(context.row.original),
      enableSorting: sortable,
      sortFn,
      sortUndefined: 'last',
      enableColumnFilter: filter !== undefined,
      filterFn: (row, _columnId, value: DataGridFilterValue) => matches(row.original, value),
      size: width ?? defaultDataGridColumnWidth,
      minSize: dataGridColumnWidthLimits.min,
      maxSize: dataGridColumnWidthLimits.max,
      meta: { width, align, grow },
   };
};

export type GridHeader = {
   id: string;
   columnId: string;
   /** Plain header of the column (drag ghost, labels). */
   label: string;
   content: ReactNode;
   /** Effective width (px): the user's or the definition's, clamped to the limits. Minimum width for a `grow` column. */
   width: number;
   /** Takes the remaining space (`DataGridColumn.grow`). */
   grow: boolean;
   align?: DataGridColumnMeta['align'];
   sortable: boolean;
   sorted: false | 'asc' | 'desc';
   /** Cycles ascending → descending → none. */
   toggleSorting: () => void;
};

type GridCell = {
   id: string;
   columnId: string;
   content: ReactNode;
   align?: DataGridColumnMeta['align'];
};

export type GridRow<TRow extends DataGridRow> = {
   id: string;
   original: TRow;
   cells: GridCell[];
};

type UseGridModelOptions<TRow extends DataGridRow> = {
   mode: DataGridMode;
   locale: DataGridLocale;
   rows: readonly TRow[];
   columns: readonly DataGridColumn<TRow>[];
   getRowId: (row: TRow) => string;
   sorting: DataGridSort | null;
   onSortingChange: (sorting: DataGridSort | null) => void;
   pagination: DataGridPaginationState;
   filters: DataGridFilters;
   /** Hidden column ids; their filter and sorting are not applied. */
   hiddenColumns: readonly string[];
   /** Column order (ids); columns missing from the list go last, in definition order. */
   columnOrder: readonly string[];
   columnWidths: DataGridColumnWidths;
   /** Total records in `server` mode; `undefined` if unknown. Not used in `client` mode. */
   rowCount: number | undefined;
   /** `true` with row selection: also returns the ids of all filtered rows (`client` mode only). */
   collectFilteredRowIds?: boolean;
};

const noRowIds: readonly string[] = [];

/**
 * Builds the controlled table and returns the model to draw. State slices are built from primitives or stable inputs:
 * TanStack compares external state shallowly and would rewrite it if every render passed a new object. The compiler
 * memoizes the slices on these inputs; `columns`, `rows`, `filters` and `hiddenColumns` must be stable references.
 *
 * Filter and sorting of a hidden column are not passed to the table, so they have no invisible effect (they stay in your
 * state and return when the column is shown again).
 */
export const useGridModel = <TRow extends DataGridRow>({
   mode,
   locale,
   rows,
   columns,
   getRowId,
   sorting,
   onSortingChange,
   pagination,
   filters,
   hiddenColumns,
   columnOrder,
   columnWidths,
   rowCount,
   collectFilteredRowIds = false,
}: UseGridModelOptions<TRow>) => {
   const server = mode !== 'client';
   const sortId = sorting?.id;
   const sortDesc = sorting?.desc === true;
   let sortingState: SortingState = [];
   if (sortId !== undefined && !hiddenColumns.includes(sortId)) sortingState = [{ id: sortId, desc: sortDesc }];

   const filterableIds = columns.filter((column) => column.filter && !hiddenColumns.includes(column.id)).map((column) => column.id);
   const columnFiltersState: ColumnFiltersState = Object.entries(filters)
      .filter(([id]) => filterableIds.includes(id))
      .map(([id, value]) => ({ id, value }));
   const columnVisibilityState: ColumnVisibilityState = Object.fromEntries(hiddenColumns.map((id) => [id, false]));
   const columnOrderState: ColumnOrderState = [...columnOrder];
   const columnSizingState: ColumnSizingState = { ...columnWidths };

   const { pageSize } = pagination;
   const paginationState: PaginationState = { pageIndex: pagination.pageIndex, pageSize };

   const sortFn = createSortFn(locale.code);
   const table = useTable({
      features: gridFeatures,
      columns: columns.map((column) => toColumnDef(column, locale, sortFn)),
      data: rows,
      getRowId: (row) => getRowId(row),
      state: {
         sorting: sortingState,
         pagination: paginationState,
         columnFilters: columnFiltersState,
         columnVisibility: columnVisibilityState,
         columnOrder: columnOrderState,
         columnSizing: columnSizingState,
      },
      onSortingChange: (updater) => onSortingChange(functionalUpdate(updater, sortingState)[0] ?? null),
      manualFiltering: server,
      manualSorting: server,
      manualPagination: server,
      rowCount,
      enableMultiSort: false,
      sortDescFirst: false,
      autoResetPageIndex: false,
   });

   // In `client` mode a page out of range (typed into the URL, or after filtering) is clamped to the last one, without
   // writing it back. The page count comes from the filtered rows.
   let { pageIndex } = pagination;
   let pageRows = table.getRowModel().rows;
   if (!server) {
      const filteredRows = table.getPrePaginatedRowModel().rows;
      const lastIndex = Math.max(0, Math.ceil(filteredRows.length / pageSize) - 1);
      if (pageIndex > lastIndex) {
         pageIndex = lastIndex;
         pageRows = filteredRows.slice(lastIndex * pageSize, (lastIndex + 1) * pageSize);
      }
   }

   const headers = table.getHeaderGroups().flatMap((group) =>
      group.headers.map((header): GridHeader => ({
         id: header.id,
         columnId: header.column.id,
         label: String(header.column.columnDef.header),
         content: flexRender(header.column.columnDef.header, header.getContext()),
         width: header.getSize(),
         grow: header.column.columnDef.meta?.grow === true,
         align: header.column.columnDef.meta?.align,
         sortable: header.column.getCanSort(),
         sorted: header.column.getIsSorted(),
         toggleSorting: () => header.column.toggleSorting(),
      })),
   );

   const gridRows = pageRows.map((row): GridRow<TRow> => ({
      id: row.id,
      original: row.original,
      cells: row.getVisibleCells().map((cell) => ({
         id: cell.id,
         columnId: cell.column.id,
         content: flexRender(cell.column.columnDef.cell, cell.getContext()),
         align: cell.column.columnDef.meta?.align,
      })),
   }));

   // While the total is unknown in `server` mode (first load) there are at least as many pages as the current one.
   let total: number | undefined = table.getRowCount();
   let pageCount = table.getPageCount();
   if (server) {
      total = rowCount;
      if (rowCount === undefined) pageCount = pageIndex + 1;
   }

   // All filtered rows (every page); collected only with selection in `client` mode.
   let filteredRowIds = noRowIds;
   if (collectFilteredRowIds && !server) filteredRowIds = table.getPrePaginatedRowModel().rows.map((row) => row.id);

   return { headers, rows: gridRows, pageIndex, pageCount, rowCount: total, filteredRowIds };
};
