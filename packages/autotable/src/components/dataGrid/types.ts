import type { QueryKey, UseQueryOptions } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { DataGridFilterValue, NumberRangeValue } from '../../lib/types/dataGridFilter';
import type { DateRangeValue, IconComponent, InputOption } from '@kasimpasaoglu/react-inputs';

/**
 * Public contract of the grid. You only see these types; the translation to TanStack Table is in `tanstack.ts`, so a
 * version upgrade does not affect your pages.
 */

/** A row: a plain object. A type declared with `interface` is not accepted here, use `type`. */
export type DataGridRow = Record<string, unknown>;

/** `client`: all data is at hand, the grid sorts and pages. `server` / `cursor`: data comes page by page. */
export type DataGridMode = 'client' | 'server' | 'cursor';

/**
 * Query that loads the options; its result is the option list itself. TanStack Query types are invariant, so the factory
 * spells out the type parameters: `queryOptions<InputOption[], Error, InputOption[], QueryKey>(…)`.
 */
export type DataGridOptionsQuery = UseQueryOptions<InputOption[], Error, InputOption[], QueryKey>;

export type DataGridFilterOptions = readonly InputOption[] | DataGridOptionsQuery;

/** Props given to a custom filter input. */
export type DataGridFilterInputProps<TValue> = {
   /** Column header (`Contains` for text filters). */
   label: string;
   /** The value being edited; `undefined` when there is none. */
   value: TValue | undefined;
   /** Updates the draft; saved by "Apply", Enter or clicking outside. `undefined` (or an empty value) removes the filter. */
   onChange: (value: TValue | undefined) => void;
   /** Writes the value at once and closes the popover, e.g. for a single choice. */
   onApply: (value: TValue | undefined) => void;
};

export type DataGridOptionsInputProps<TValue> = DataGridFilterInputProps<TValue> & {
   /** Empty while the options query is loading. */
   options: readonly InputOption[];
   /** The options query failed. */
   disabled: boolean;
};

/** Custom filter inputs by filter type. Each function returns your input; call hooks inside that component, not here. */
export type DataGridFilterInputs = {
   text?: (props: DataGridFilterInputProps<string>) => ReactNode;
   select?: (props: DataGridOptionsInputProps<string>) => ReactNode;
   multiSelect?: (props: DataGridOptionsInputProps<string[]>) => ReactNode;
   boolean?: (props: DataGridFilterInputProps<boolean>) => ReactNode;
   dateRange?: (props: DataGridFilterInputProps<DateRangeValue>) => ReactNode;
   numberRange?: (props: DataGridFilterInputProps<NumberRangeValue> & { min: number; max: number }) => ReactNode;
};

/** Filter type and, optionally, the input drawn in the popover instead of the built-in one. */
type FilterInput<TType extends keyof DataGridFilterInputs> = { type: TType; renderInput?: DataGridFilterInputs[TType] };

type DataGridOptionsFilter = {
   /** A static list or a query that loads the options. */
   options: DataGridFilterOptions;
   /** Format check of a value from the URL (e.g. a UUID); values that fail are silently dropped. */
   isValidValue?: (value: string) => boolean;
};

/**
 * Column filter: the type decides the input and the value shape. In `client` mode the grid matches by type (`text`: case
 * and diacritic insensitive "contains", `select`: equality, `multiSelect`: "one of", `dateRange` and `numberRange`: range,
 * `boolean`: equality); `match` overrides it. In other modes the grid only reports the value; building the request is yours.
 */
export type DataGridColumnFilter<TRow extends DataGridRow> = {
   match?: (row: TRow, value: DataGridFilterValue) => boolean;
} & (
   | FilterInput<'text'>
   | FilterInput<'dateRange'>
   | ({
        /** Integer range with two ends (`RangeSliderInput`) for numbers. The full `min`–`max` range means no filter. */
        min: number;
        max: number;
        /** Format of the number in the chip (e.g. `20%`); the plain number if omitted. */
        formatValue?: (value: number) => string;
     } & FilterInput<'numberRange'>)
   | FilterInput<'boolean'>
   | (FilterInput<'select'> & DataGridOptionsFilter)
   | (FilterInput<'multiSelect'> & DataGridOptionsFilter)
);

type DataGridColumnBase<TRow extends DataGridRow> = {
   header: string;
   /** When given, the header of the column gets a filter button. */
   filter?: DataGridColumnFilter<TRow>;
   /** Cell content; the column value as plain text if omitted. */
   cell?: (row: TRow) => ReactNode;
   /** Initial width (px; default `defaultDataGridColumnWidth`). Users can change it by dragging the header edge. */
   width?: number;
   /**
    * Takes the space left when the table is wider than its columns; `width` (or the user's) becomes its minimum. With a
    * visible `grow` column there is no filler column. Several `grow` columns share the space equally. Without it the column
    * has a fixed width and the filler takes the extra space.
    */
   grow?: boolean;
   align?: 'start' | 'center' | 'end';
   /** Default `true`; `false` makes the header not sortable. */
   sortable?: boolean;
   /**
    * Default `true`; `false` locks the column in the column chooser and shows it even if the saved layout hides it. For a
    * column whose filter every request needs: a hidden column's filter has no chip and "Clear filters" does not touch it.
    */
   hideable?: boolean;
};

/**
 * Column definition. `id` is the key for sorting, filtering and the saved layout. Without `accessor` the value is read from
 * `row[id]`, so `id` must be a field of the row (a wrong name does not compile); with `accessor`, `id` is free.
 */
export type DataGridColumn<TRow extends DataGridRow> = DataGridColumnBase<TRow> &
   (
      | {
           id: keyof TRow & string;
           accessor?: undefined;
        }
      | {
           id: string;
           /** Sort value and default cell text. */
           accessor: (row: TRow) => unknown;
        }
   );

/** Single column sorting; unsorted is `null`. */
export type DataGridSort = { id: string; desc: boolean };

/** Column widths changed by the user (px); columns not listed use the `width` of their definition. */
export type DataGridColumnWidths = Readonly<Record<string, number>>;

export const defaultDataGridColumnWidth = 160;

/** Limits of a width set by dragging (px). */
export const dataGridColumnWidthLimits = { min: 72, max: 640 } as const;

/** `pageIndex` is 0-based. */
export type DataGridPaginationState = { pageIndex: number; pageSize: number };

/**
 * Page of a `cursor` mode grid. `after`: the page following that cursor, `before`: the page preceding it, neither: the
 * first page. For a GraphQL connection these are `first` + `after` and `last` + `before`.
 */
export type DataGridCursorPagination = { pageSize: number; after?: string; before?: string };

/** Where the loaded page stands; a GraphQL `PageInfo` can be passed as it is. */
export type DataGridPageInfo = {
   hasNextPage: boolean;
   hasPreviousPage: boolean;
   startCursor?: string | null;
   endCursor?: string | null;
};

/**
 * Row selection (opt-in, `client` mode only): adds a checkbox column first. The header box selects or clears ALL filtered
 * rows (every page) and leaves selected rows outside the filter alone. The state is yours (controlled), including dropping
 * the ids of deleted rows.
 */
export type DataGridSelection = {
   selectedIds: ReadonlySet<string>;
   onSelectionChange: (selectedIds: ReadonlySet<string>) => void;
};

/** A row action. Leave actions that should not show out of the array; you decide visibility. */
export type RowAction = {
   label: string;
   icon?: IconComponent;
   onSelect: () => void;
   variant?: 'destructive';
   disabled?: boolean;
};

/** Page sizes offered unless `pageSizes` is given; the first one is the default. */
export const dataGridPageSizes: readonly number[] = [25, 50, 100];

export const defaultDataGridPageSize = 25;
