import { Button } from '@kasimpasaoglu/react-inputs/internal';
import { Checkbox } from '@kasimpasaoglu/react-inputs';
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from '../ui/empty';
import { Skeleton } from '../ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { useColumnReorder } from '../../lib/hooks/useColumnReorder';
import { useColumnResize } from '../../lib/hooks/useColumnResize';
import type { DataGridFilters, DataGridFilterValue } from '../../lib/types/dataGridFilter';
import { useDataGridConfig } from '../../lib/config';
import { cn } from '../../lib/utils';
import { useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import { createPortal } from 'react-dom';
import { DataGridColumnChooser } from './DataGridColumnChooser';
import { DataGridFilterChip } from './DataGridFilterChip';
import { DataGridFilterPopover } from './DataGridFilterPopover';
import { DataGridHeaderCell, headClassName } from './DataGridHeaderCell';
import { DataGridCursorPaginationBar, DataGridPagination } from './DataGridPagination';
import { DataGridRowActions } from './DataGridRowActions';
import { useGridModel, type GridHeader, type GridRow } from './tanstack';
import {
   dataGridColumnWidthLimits,
   dataGridPageSizes,
   type DataGridColumn,
   type DataGridColumnWidths,
   type DataGridCursorPagination,
   type DataGridPageInfo,
   type DataGridPaginationState,
   type DataGridRow,
   type DataGridSelection,
   type DataGridSort,
   type RowAction,
} from './types';

type NumberedPages = {
   pagination: DataGridPaginationState;
   onPaginationChange: (pagination: DataGridPaginationState) => void;
   pageInfo?: never;
};

type DataGridModeProps =
   | (NumberedPages & {
        /** `rows` holds all the data; the grid filters, sorts and pages it. */
        mode: 'client';
        rowCount?: never;
        /** Adds a checkbox column; the box in the header selects all filtered rows, other pages included. */
        selection?: DataGridSelection;
     })
   | (NumberedPages & {
        /** `rows` holds only the current page; turning sorting, filters and page into a request is up to you. */
        mode: 'server';
        /** Total number of records; `undefined` until the first response. */
        rowCount: number | undefined;
        /** Only in `client` mode: elsewhere the grid does not know "all filtered rows". */
        selection?: never;
     })
   | {
        /** Like `server`, for APIs that page with cursors (GraphQL connections): previous / next instead of page numbers. */
        mode: 'cursor';
        pagination: DataGridCursorPagination;
        /** Changing the sorting or a filter must go back to the first page; `useCursorGridState` does that. */
        onPaginationChange: (pagination: DataGridCursorPagination) => void;
        /** Of the loaded page; `undefined` until the first response. */
        pageInfo: DataGridPageInfo | undefined;
        /** Total number of records, if the API returns it. */
        rowCount?: number;
        selection?: never;
     };

type DataGridProps<TRow extends DataGridRow> = DataGridModeProps & {
   /** Stable key of the grid (`useGridLayout` stores the column layout under it); `data-grid-id` in the DOM. */
   gridId: string;
   rows: readonly TRow[];
   /** Keep the reference stable (define at module level); a new one rebuilds the column model. */
   columns: readonly DataGridColumn<TRow>[];
   getRowId: (row: TRow) => string;
   /** `true` while there is no data yet: skeleton rows are drawn. Keep `false` while old rows stay between pages. */
   loading?: boolean;
   /** Loading failed: an error replaces the rows and the empty state (`loading` wins). Header and pagination stay usable. */
   error?: boolean;
   /** When given, a retry button is shown under the error message. */
   onRetry?: () => void;
   emptyMessage?: string;
   /** Single column; `null` is unsorted. Header clicks cycle ascending → descending → none. Page reset is up to you. */
   sorting: DataGridSort | null;
   onSortingChange: (sorting: DataGridSort | null) => void;
   /** Page sizes to choose from. Default 25, 50, 100. */
   pageSizes?: readonly number[];
   /** Active filters (controlled); those of visible columns are shown as chips in the toolbar. */
   filters?: DataGridFilters;
   /** When given, columns with a `filter` get a filter button in the header. Resetting the page is up to you. */
   onFiltersChange?: (filters: DataGridFilters) => void;
   /** Hidden column ids (controlled). Filter and sorting of a hidden column are not applied. */
   hiddenColumns?: readonly string[];
   /** When given, the column chooser is shown (connect it with `useGridLayout`). */
   onHiddenColumnsChange?: (hidden: string[]) => void;
   /** Column order (controlled); columns missing from the list go last, in definition order. */
   columnOrder?: readonly string[];
   /** When given, headers can be dragged (or moved with Alt+←/→ when focused). Hidden columns keep their place. */
   onColumnOrderChange?: (order: string[]) => void;
   /** Widths changed by the user (controlled); other columns use the `width` of their definition. */
   columnWidths?: DataGridColumnWidths;
   /** When given, the right edge of a header resizes the column (called on release); double click restores the default. */
   onColumnWidthsChange?: (widths: Record<string, number>) => void;
   /** When given, the column chooser offers to reset visibility, order and widths. */
   onLayoutReset?: () => void;
   /** When given, rows can be clicked and opened with the keyboard (focus + Enter). */
   onRowClick?: (row: TRow) => void;
   /** When given, a pinned actions column is added on the right; clicks on it do not trigger `onRowClick`. */
   getRowActions?: (row: TRow) => RowAction[];
   /**
    * Extra class of a row (e.g. a tone or a short highlight); `undefined` adds none. The selected look
    * (`data-state="selected"`) is yours as well, so avoid a conflicting background.
    */
   getRowClassName?: (row: TRow) => string | undefined;
   /**
    * Your own buttons in the toolbar, after the filter chips and "Clear filters". The grid does not touch them: you decide
    * what shows when. `Button variant="ghost" size="sm"` matches "Clear filters".
    */
   toolbarActions?: ReactNode;
   /** Goes to the root card. Give it a height (`h-*`, `max-h-*` or a flex chain) for sticky header and centered states. */
   className?: string;
};

const alignClassNames = { start: 'text-start', center: 'text-center', end: 'text-end' } as const;

const alignClassName = (align: GridHeader['align'] = 'start') => alignClassNames[align];

const noFilters: DataGridFilters = {};

const noIds: readonly string[] = [];

const noWidths: DataGridColumnWidths = {};

/** Row and header heights (px; `h-7.5`, `h-8.5`): the number of skeleton rows is derived from the container height. */
const rowHeight = 30;
const headHeight = 34;

const cellClassName = 'border-b border-border/40 px-3 py-0';

/** Without a filler column (`grow`) the last cell of a row is the table edge, so it gets no divider. */
const dataCellClassName = cn(cellClassName, 'overflow-hidden border-r border-r-border/35 text-ellipsis last:border-r-0');

/** The actions cell stays pinned on the right; being opaque, it paints the row hover as a layer on top. */
const actionsCellClassName = cn(
   cellClassName,
   'sticky right-0 w-12 border-l border-l-border/45 bg-card px-0 text-center *:relative',
   'before:pointer-events-none before:absolute before:inset-0 before:bg-muted/50 before:opacity-0 group-hover/row:before:opacity-100 group-has-aria-expanded/row:before:opacity-100 group-data-[state=selected]/row:before:opacity-100',
);

/** Width of the selection column (px; `w-10`): added to the minimum table width. */
const selectionColumnWidth = 40;

/** Selection cell: centered checkbox; the click does not open the row (`stopPropagation` on the cell). */
const selectionCellClassName = cn(cellClassName, 'w-10 border-r border-r-border/35 px-0');

const skeletonWidths = ['w-9/12', 'w-1/2', 'w-2/5'] as const;

const stopPropagation = (event: SyntheticEvent) => event.stopPropagation();

/** The `<col>` of a `grow` column gets no width, so it takes the rest; the table `minWidth` keeps its minimum. */
const colStyle = (header: GridHeader) => {
   if (header.grow) return undefined;
   return { width: header.width };
};

/** Completes the column ids in definition order: missing ones go last, unknown ones are skipped. */
const completeOrder = (order: readonly string[], ids: readonly string[]) => {
   const known = order.filter((id) => ids.includes(id));
   return [...known, ...ids.filter((id) => !known.includes(id))];
};

/**
 * Moves `columnId` in front of the visible column at `index` (after the last one if `index` is at the end). Hidden
 * columns keep their place in the full order.
 */
const moveColumn = (order: readonly string[], visibleIds: readonly string[], columnId: string, index: number) => {
   const next = order.filter((id) => id !== columnId);
   const before: string | undefined = visibleIds[index];
   let position = next.length;
   if (before !== undefined && before !== columnId) position = next.indexOf(before);
   else {
      const lastVisible = visibleIds.filter((id) => id !== columnId).at(-1);
      if (lastVisible !== undefined) position = next.indexOf(lastVisible) + 1;
   }
   next.splice(position, 0, columnId);
   return next;
};

/** Targets that do not count as a row click: elements with their own click and areas marked `data-row-click-ignore`. */
const rowClickIgnoreSelector =
   'a, button, input, textarea, select, label, [role="button"], [role="checkbox"], [role="combobox"], [contenteditable], [data-row-click-ignore]';

/**
 * Whether the click belongs to the row itself. Clicks on interactive elements in a cell stay there. Portal content
 * (select list, menu, dialog) is outside the row in the DOM but its React events bubble to it; that does not open the row
 * either, and neither does selecting cell text by dragging.
 */
const isOwnRowClick = (event: SyntheticEvent<HTMLElement>) => {
   const row = event.currentTarget;
   const { target } = event;
   if (!(target instanceof Element) || !row.contains(target)) return false;
   const interactive = target.closest(rowClickIgnoreSelector);
   if (interactive && row.contains(interactive)) return false;
   return window.getSelection()?.isCollapsed !== false;
};

/** Selection state of a row; `undefined`: selection is off and the column is not drawn. */
type RowSelectionState = { selected: boolean; onChange: (checked: boolean) => void };

type BodyRowProps<TRow extends DataGridRow> = {
   row: GridRow<TRow>;
   draggingColumnId: string | undefined;
   /** Empty filler cell at the end; not drawn while a visible `grow` column exists. */
   filler: boolean;
   selection?: RowSelectionState;
   onRowClick?: (row: TRow) => void;
   getRowActions?: (row: TRow) => RowAction[];
   /** Your row class (`getRowClassName`). */
   rowClassName?: string;
};

const BodyRow = <TRow extends DataGridRow>({
   row,
   draggingColumnId,
   filler,
   selection,
   onRowClick,
   getRowActions,
   rowClassName,
}: BodyRowProps<TRow>) => {
   const { locale } = useDataGridConfig();
   let rowState: 'selected' | undefined;
   if (selection?.selected) rowState = 'selected';
   const selectionCell = selection && (
      <TableCell className={selectionCellClassName} onClick={stopPropagation} onKeyDown={stopPropagation}>
         <Checkbox className="justify-center" ariaLabel={locale.grid.selectRow} checked={selection.selected} onChange={selection.onChange} />
      </TableCell>
   );
   const cells = row.cells.map((cell) => (
      <TableCell
         key={cell.id}
         className={cn(dataCellClassName, alignClassName(cell.align), cell.columnId === draggingColumnId && 'bg-signal-subtle/60')}
      >
         {cell.content}
      </TableCell>
   ));
   const fillerCell = filler && <TableCell className={cellClassName} />;
   // The menu is in a portal, yet React events bubble to the row; click and Enter are stopped at the cell.
   const actionsCell = getRowActions && (
      <TableCell className={actionsCellClassName} onClick={stopPropagation} onKeyDown={stopPropagation}>
         <DataGridRowActions actions={getRowActions(row.original)} />
      </TableCell>
   );

   if (!onRowClick) {
      return (
         <TableRow className={cn('group/row h-7.5', rowClassName)} data-state={rowState}>
            {selectionCell}
            {cells}
            {fillerCell}
            {actionsCell}
         </TableRow>
      );
   }
   return (
      <TableRow
         tabIndex={0}
         data-state={rowState}
         className={cn(
            'group/row h-7.5 cursor-pointer focus-visible:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
            rowClassName,
         )}
         onClick={(event) => {
            if (isOwnRowClick(event)) onRowClick(row.original);
         }}
         onKeyDown={(event) => {
            // Only when the row itself is focused; Enter on a button in a cell does not open the row.
            if (event.key === 'Enter' && event.target === event.currentTarget) onRowClick(row.original);
         }}
      >
         {selectionCell}
         {cells}
         {fillerCell}
         {actionsCell}
      </TableRow>
   );
};

type SkeletonRowsProps = {
   count: number;
   columnCount: number;
   filler: boolean;
   hasActions: boolean;
   hasSelection: boolean;
};

const SkeletonRows = ({ count, columnCount, filler, hasActions, hasSelection }: SkeletonRowsProps) =>
   Array.from({ length: count }, (_, rowIndex) => (
      <TableRow key={rowIndex} className="h-7.5 hover:bg-transparent">
         {hasSelection && (
            <TableCell className={selectionCellClassName}>
               <Skeleton className="mx-auto size-4 rounded-sm" />
            </TableCell>
         )}
         {Array.from({ length: columnCount }, (_, cellIndex) => (
            <TableCell key={cellIndex} className={dataCellClassName}>
               <Skeleton className={cn('h-2.5 rounded-full', skeletonWidths[(rowIndex + cellIndex) % skeletonWidths.length])} />
            </TableCell>
         ))}
         {filler && <TableCell className={cellClassName} />}
         {hasActions && (
            <TableCell className={actionsCellClassName}>
               <Skeleton className="mx-auto size-4 rounded-sm" />
            </TableCell>
         )}
      </TableRow>
   ));

type ActiveFilter<TRow extends DataGridRow> = {
   column: DataGridColumn<TRow>;
   value: DataGridFilterValue;
};

/**
 * Generic table: give it rows and column definitions (logic by TanStack Table, look by the shadcn `table`). Sorting,
 * pagination, filters and column layout are controlled; you decide where the state lives (URL, localStorage).
 *
 * Card layout: record count, active filter chips, your buttons (`toolbarActions`) and the column chooser on top; the
 * scrolling table in the middle; a centered message when empty or failed; pagination at the bottom. The header stays on
 * top while scrolling and wide tables scroll sideways: the scroll container is the grid's own box and the
 * `overflow-x-auto` wrapper of the shadcn `Table` is neutralized (otherwise the sticky header would bind to it and never
 * stick). The table uses `border-separate`; with `collapse` the bottom border of the sticky header would scroll away with
 * the rows, so borders are on the cells.
 *
 * Widths come from `table-fixed` + `<colgroup>`; an empty filler column takes the space left after the visible columns
 * (a visible `grow` column takes it instead), and the actions column is pinned right. Cells are one line with ellipsis.
 *
 * Filters live in a popover opened from the header; an active one shows as a toolbar chip that opens it too. Filters are
 * bound to column ids: hiding a column stops its filter and sorting from applying and hides the chip.
 */
export const DataGrid = <TRow extends DataGridRow>(props: DataGridProps<TRow>) => {
   const {
      gridId,
      mode,
      rows,
      rowCount,
      columns,
      getRowId,
      loading = false,
      error = false,
      onRetry,
      emptyMessage,
      pageSizes = dataGridPageSizes,
      sorting,
      onSortingChange,
      filters = noFilters,
      onFiltersChange,
      hiddenColumns: requestedHiddenColumns = noIds,
      onHiddenColumnsChange,
      columnOrder = noIds,
      onColumnOrderChange,
      columnWidths = noWidths,
      onColumnWidthsChange,
      onLayoutReset,
      onRowClick,
      getRowActions,
      getRowClassName,
      toolbarActions,
      selection,
      className,
   } = props;
   const { locale, icons } = useDataGridConfig();
   const messages = locale.grid;
   const scrollRef = useRef<HTMLDivElement | null>(null);
   const [openFilterId, setOpenFilterId] = useState<string | null>(null);
   const [measuredRowCount, setMeasuredRowCount] = useState<number | null>(null);

   const columnIds = columns.map((column) => column.id);
   const order = completeOrder(columnOrder, columnIds);
   // A column that cannot be hidden (`hideable: false`) shows even if the saved layout hides it.
   const lockedIds = columns.filter((column) => column.hideable === false).map((column) => column.id);
   const hiddenColumns = requestedHiddenColumns.filter((id) => !lockedIds.includes(id));

   const { resize, startResize } = useColumnResize({
      min: dataGridColumnWidthLimits.min,
      max: dataGridColumnWidthLimits.max,
      onResizeEnd: (columnId, width) => onColumnWidthsChange?.({ ...columnWidths, [columnId]: width }),
   });
   // While resizing the width is applied live; the value is saved on release.
   let liveWidths = columnWidths;
   if (resize) liveWidths = { ...columnWidths, [resize.columnId]: resize.width };

   const model = useGridModel({
      mode,
      locale,
      rows,
      columns,
      getRowId,
      sorting,
      onSortingChange,
      pagination: { pageIndex: props.mode === 'cursor' ? 0 : props.pagination.pageIndex, pageSize: props.pagination.pageSize },
      filters,
      hiddenColumns,
      columnOrder: order,
      columnWidths: liveWidths,
      rowCount,
      collectFilteredRowIds: selection !== undefined,
   });
   const visibleIds = model.headers.map((header) => header.columnId);

   const reorder = (columnId: string, index: number) => onColumnOrderChange?.(moveColumn(order, visibleIds, columnId, index));
   const { drag, startDrag } = useColumnReorder({ getScrollElement: () => scrollRef.current, onDrop: reorder });

   const headerCell = (columnId: string) => scrollRef.current?.querySelector<HTMLElement>(`[data-column-id="${CSS.escape(columnId)}"]`);

   /** Keyboard move: focus stays on the moved header (it can be lost while React moves the node). */
   const moveByKey = (columnId: string, direction: -1 | 1) => {
      const index = visibleIds.indexOf(columnId);
      if (direction < 0 && index > 0) reorder(columnId, index - 1);
      else if (direction > 0 && index < visibleIds.length - 1) reorder(columnId, index + 2);
      else return;
      requestAnimationFrame(() => headerCell(columnId)?.querySelector<HTMLElement>('[data-sort-trigger]')?.focus());
   };

   // A `grow` column can be wider than its minimum; dragging starts from the on-screen width (else the handle jumps).
   const resizeStartWidth = (header: GridHeader) => {
      const rendered = header.grow ? headerCell(header.columnId)?.offsetWidth : undefined;
      if (rendered === undefined) return header.width;
      return Math.min(rendered, dataGridColumnWidthLimits.max);
   };

   const resetWidth = (columnId: string) => {
      if (!onColumnWidthsChange || !(columnId in columnWidths)) return;
      const next = { ...columnWidths };
      delete next[columnId];
      onColumnWidthsChange(next);
   };

   /** Number of skeleton rows that fill the container; measured again when its size changes. */
   const observeScroll = (element: HTMLDivElement | null) => {
      scrollRef.current = element;
      if (!element) return undefined;
      const observer = new ResizeObserver(() =>
         setMeasuredRowCount(Math.max(1, Math.ceil((element.clientHeight - headHeight) / rowHeight))),
      );
      observer.observe(element);
      return () => observer.disconnect();
   };

   const columnsById = new Map<string, DataGridColumn<TRow>>(columns.map((column) => [column.id, column]));
   const activeFilters = visibleIds.flatMap((id): ActiveFilter<TRow>[] => {
      const column = columnsById.get(id);
      const value = filters[id];
      if (!onFiltersChange || !column?.filter || value === undefined) return [];
      return [{ column, value }];
   });

   // An empty value removes the filter.
   const setFilter = (columnId: string, value: DataGridFilterValue | undefined) => {
      if (!onFiltersChange) return;
      if (value === undefined && !(columnId in filters)) return;
      const next: Record<string, DataGridFilterValue> = { ...filters };
      if (value === undefined) delete next[columnId];
      else next[columnId] = value;
      onFiltersChange(next);
   };

   // Clears only filters with a visible chip; a hidden column's filter is kept and returns with the column.
   const clearFilters = () => {
      if (!onFiltersChange) return;
      const next: Record<string, DataGridFilterValue> = { ...filters };
      for (const { column } of activeFilters) delete next[column.id];
      onFiltersChange(next);
   };

   const openFilter = (columnId: string) => {
      headerCell(columnId)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      setOpenFilterId(columnId);
   };

   // Selection: the header box adds / removes all filtered rows and leaves selected rows outside the filter alone.
   const changeSelection = (ids: readonly string[], checked: boolean) => {
      if (!selection) return;
      const next = new Set(selection.selectedIds);
      for (const id of ids) {
         if (checked) next.add(id);
         else next.delete(id);
      }
      selection.onSelectionChange(next);
   };
   const selectedFilteredCount = model.filteredRowIds.filter((id) => selection?.selectedIds.has(id)).length;
   const allFilteredSelected = model.filteredRowIds.length > 0 && selectedFilteredCount === model.filteredRowIds.length;

   const hasActions = getRowActions !== undefined;
   const hasSelection = selection !== undefined;
   const filler = !model.headers.some((header) => header.grow);
   const tableMinWidth =
      model.headers.reduce((sum, header) => sum + header.width, 0) + (hasActions ? 48 : 0) + (hasSelection ? selectionColumnWidth : 0);
   const showRows = loading || (!error && model.rows.length > 0);
   const skeletonRowCount = Math.min(measuredRowCount ?? 10, props.pagination.pageSize);

   // Pagination stays usable on error (changing page, size or sorting requests again); only the `1–25 / 250` text,
   // which would contradict the rows shown, is hidden.
   let rangeRowCount = model.rowCount;
   if (error) rangeRowCount = undefined;
   let countLabel = messages.records('—', undefined);
   if (!loading && !error && model.rowCount !== undefined)
      countLabel = messages.records(model.rowCount.toLocaleString(locale.code), model.rowCount);

   let message: ReactNode = null;
   if (!loading && error) {
      message = (
         <Empty>
            {/* Screen readers announce the message; `alert` is only on the header so the button text stays out of it. */}
            <EmptyHeader role="alert">
               <EmptyMedia variant="icon">
                  <icons.error />
               </EmptyMedia>
               <EmptyTitle>{messages.loadError}</EmptyTitle>
            </EmptyHeader>
            {onRetry && (
               <EmptyContent>
                  <Button variant="outline" size="sm" onClick={onRetry}>
                     <icons.retry data-icon="inline-start" />
                     {messages.retry}
                  </Button>
               </EmptyContent>
            )}
         </Empty>
      );
   } else if (!showRows) {
      message = (
         <Empty>
            <EmptyHeader>
               <EmptyMedia variant="icon">
                  <icons.empty />
               </EmptyMedia>
               <EmptyTitle>{emptyMessage ?? messages.empty}</EmptyTitle>
            </EmptyHeader>
            {activeFilters.length > 0 && (
               <EmptyContent>
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                     {messages.clearFilters}
                  </Button>
               </EmptyContent>
            )}
         </Empty>
      );
   }

   return (
      <div
         data-slot="data-grid"
         data-grid-id={gridId}
         className={cn('flex min-h-0 flex-col overflow-hidden rounded-xl bg-card text-card-foreground shadow-2xl', className)}
      >
         <div className="flex min-h-13 flex-wrap items-center gap-2 py-2.5 pr-2.5 pl-4">
            <span className="font-mono text-xs whitespace-nowrap text-muted-foreground">{countLabel}</span>
            {activeFilters.length > 0 && <span aria-hidden className="h-4 w-px bg-border/70" />}
            <div className="flex min-w-0 flex-auto flex-wrap items-center gap-1.5">
               {activeFilters.map(({ column, value }) => {
                  if (!column.filter) return null;
                  return (
                     <DataGridFilterChip
                        key={column.id}
                        label={column.header}
                        filter={column.filter}
                        value={value}
                        onOpen={() => openFilter(column.id)}
                        onRemove={() => setFilter(column.id, undefined)}
                     />
                  );
               })}
               {activeFilters.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={clearFilters}>
                     {messages.clearFilters}
                  </Button>
               )}
               {toolbarActions}
            </div>
            {onHiddenColumnsChange && (
               <DataGridColumnChooser
                  columns={order.flatMap((id) => columnsById.get(id) ?? [])}
                  hidden={hiddenColumns}
                  onChange={onHiddenColumnsChange}
                  onReset={onLayoutReset}
               />
            )}
         </div>
         <div
            ref={observeScroll}
            className="min-h-0 flex-auto overflow-auto border-t border-border/55 *:data-[slot=table-container]:overflow-visible"
         >
            <Table className="table-fixed border-separate border-spacing-0" style={{ minWidth: tableMinWidth }}>
               <colgroup>
                  {hasSelection && <col className="w-10" />}
                  {model.headers.map((header) => (
                     <col key={header.id} style={colStyle(header)} />
                  ))}
                  {filler && <col />}
                  {hasActions && <col className="w-12" />}
               </colgroup>
               <TableHeader className="sticky top-0 z-10">
                  <TableRow className="hover:bg-transparent">
                     {hasSelection && (
                        <TableHead className={cn(headClassName, 'px-0')}>
                           <Checkbox
                              className="justify-center"
                              ariaLabel={messages.selectAllRows}
                              checked={allFilteredSelected}
                              indeterminate={selectedFilteredCount > 0 && !allFilteredSelected}
                              disabled={model.filteredRowIds.length === 0}
                              onChange={(checked) => changeSelection(model.filteredRowIds, checked)}
                           />
                        </TableHead>
                     )}
                     {model.headers.map((header) => {
                        const column = columnsById.get(header.columnId);
                        let filterControl: ReactNode = null;
                        if (onFiltersChange && column?.filter) {
                           filterControl = (
                              <DataGridFilterPopover
                                 label={column.header}
                                 filter={column.filter}
                                 value={filters[column.id]}
                                 onChange={(value) => setFilter(column.id, value)}
                                 open={openFilterId === column.id}
                                 onOpenChange={(open) => setOpenFilterId(open ? column.id : null)}
                              />
                           );
                        }
                        return (
                           <DataGridHeaderCell
                              key={header.id}
                              header={header}
                              filtered={filterControl !== null && filters[header.columnId] !== undefined}
                              filterControl={filterControl}
                              dragging={drag?.columnId === header.columnId}
                              resizing={resize?.columnId === header.columnId}
                              onDragStart={onColumnOrderChange && ((event) => startDrag(event, header.columnId, header.label))}
                              onMove={onColumnOrderChange && ((direction) => moveByKey(header.columnId, direction))}
                              onResizeStart={
                                 onColumnWidthsChange && ((event) => startResize(event, header.columnId, resizeStartWidth(header)))
                              }
                              onResizeReset={() => resetWidth(header.columnId)}
                           />
                        );
                     })}
                     {filler && <TableHead className={headClassName} />}
                     {hasActions && (
                        <TableHead className={cn(headClassName, 'sticky right-0 border-l border-l-border/45')}>
                           <span className="sr-only">{messages.actions}</span>
                        </TableHead>
                     )}
                  </TableRow>
               </TableHeader>
               {showRows && (
                  <TableBody>
                     {loading && (
                        <SkeletonRows
                           count={skeletonRowCount}
                           columnCount={model.headers.length}
                           filler={filler}
                           hasActions={hasActions}
                           hasSelection={hasSelection}
                        />
                     )}
                     {!loading &&
                        model.rows.map((row) => (
                           <BodyRow
                              key={row.id}
                              row={row}
                              draggingColumnId={drag?.columnId}
                              filler={filler}
                              selection={
                                 selection && {
                                    selected: selection.selectedIds.has(row.id),
                                    onChange: (checked) => changeSelection([row.id], checked),
                                 }
                              }
                              onRowClick={onRowClick}
                              getRowActions={getRowActions}
                              rowClassName={getRowClassName?.(row.original)}
                           />
                        ))}
                  </TableBody>
               )}
            </Table>
         </div>
         {message && <div className="flex min-h-0 flex-[1000_1_0%] items-center justify-center overflow-auto px-4 py-6">{message}</div>}
         <div className="border-t border-border/55 py-2 pr-2.5 pl-4">
            {props.mode === 'cursor' ? (
               <DataGridCursorPaginationBar
                  pageSize={props.pagination.pageSize}
                  pageSizes={pageSizes}
                  pageInfo={props.pageInfo}
                  onChange={props.onPaginationChange}
               />
            ) : (
               <DataGridPagination
                  pageIndex={model.pageIndex}
                  pageCount={model.pageCount}
                  pageSize={props.pagination.pageSize}
                  pageSizes={pageSizes}
                  rowCount={rangeRowCount}
                  onPageChange={(pageIndex) => props.onPaginationChange({ pageIndex, pageSize: props.pagination.pageSize })}
                  onPageSizeChange={(pageSize) => props.onPaginationChange({ pageIndex: 0, pageSize })}
               />
            )}
         </div>
         {drag &&
            createPortal(
               <>
                  <div
                     aria-hidden
                     data-slot="data-grid-overlay"
                     className="pointer-events-none fixed z-60 flex -rotate-1 items-center gap-1.5 rounded-lg border border-signal bg-popover pr-3 pl-1.5 text-xs font-bold text-popover-foreground shadow-lg"
                     style={{ left: drag.ghost.x, top: drag.ghost.y, width: drag.ghost.width, height: drag.ghost.height }}
                  >
                     <icons.drag className="size-3.5 flex-none text-signal" />
                     <span className="truncate">{drag.label}</span>
                  </div>
                  {drag.drop && (
                     <div
                        aria-hidden
                        className="pointer-events-none fixed z-60 -ml-px w-0.5 bg-signal"
                        style={{ left: drag.drop.x, top: drag.drop.top, height: drag.drop.height }}
                     >
                        <span className="absolute top-0 -left-0.75 size-2 rounded-full bg-signal" />
                     </div>
                  )}
               </>,
               document.body,
            )}
         {resize &&
            createPortal(
               <div
                  aria-hidden
                  data-slot="data-grid-overlay"
                  className="pointer-events-none fixed z-60 -translate-x-1/2 -translate-y-full rounded-md bg-foreground px-1.5 py-0.5 font-mono text-xs text-background"
                  style={{ left: resize.x, top: resize.y - 6 }}
               >
                  {resize.width} px
               </div>,
               document.body,
            )}
      </div>
   );
};
