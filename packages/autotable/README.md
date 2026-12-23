# @kasimpasaoglu/react-autotable

Data grid for React 19. You give it rows and a list of columns; it draws the table with sorting, column filters and
pagination. Row selection, row actions, and columns the user can move, resize and hide are optional. It works with data
already in the browser and with APIs that return one page at a time, with or without Tailwind CSS.

- [Setup](#setup)
- [First grid](#first-grid)
- [Columns](#columns)
- [Filters](#filters)
- [Data from a server](#data-from-a-server)
- [Row click, actions and selection](#row-click-actions-and-selection)
- [Columns the user can move, resize and hide](#columns-the-user-can-move-resize-and-hide)
- [Your own filter inputs](#your-own-filter-inputs)
- [Language, icons and storage](#language-icons-and-storage)
- [Colours and dark mode](#colours-and-dark-mode)
- [All grid props](#all-grid-props)

## Setup

```sh
npm install @kasimpasaoglu/react-autotable @tanstack/react-query
```

TanStack Query has to be installed, but the app needs its `QueryClientProvider` only if a filter
[loads its options with a query](#options-from-an-api).

Then add the styles once, in one of two ways.

**The app does not use Tailwind.** Import the finished CSS in the entry file (`main.tsx`):

```ts
import '@kasimpasaoglu/react-autotable/styles.css';
```

**The app uses Tailwind CSS 4.** Import this in the app's main CSS file instead, so that Tailwind generates the classes:

```css
@import 'tailwindcss';
@import '@kasimpasaoglu/react-autotable/tailwind.css';
/* Only if the app does not have the shadcn/ui colour variables: */
@import '@kasimpasaoglu/react-autotable/theme.css';
```

Both files include the styles of `@kasimpasaoglu/react-inputs`; do not import those separately.

## First grid

```tsx
import { DataGrid, useClientGridState, type DataGridColumn } from '@kasimpasaoglu/react-autotable';

type Person = { id: string; name: string; city: string; score: number };

const people: Person[] = [
   { id: '1', name: 'Ada', city: 'London', score: 92 },
   { id: '2', name: 'Grace', city: 'New York', score: 88 },
];

const columns: DataGridColumn<Person>[] = [
   { id: 'name', header: 'Name', filter: { type: 'text' } },
   { id: 'city', header: 'City' },
   { id: 'score', header: 'Score', align: 'end', filter: { type: 'numberRange', min: 0, max: 100 } },
];

export const People = () => {
   const gridState = useClientGridState<Person>();
   return <DataGrid gridId="people" mode="client" rows={people} columns={columns} getRowId={(row) => row.id} {...gridState} />;
};
```

- `useClientGridState` holds the sorting, the filters and the current page. Spread its result onto the grid.
- `mode="client"` means `rows` holds all the data, and the grid sorts, filters and pages it.
- `gridId` is a name for this grid, `getRowId` returns the unique id of a row.

Two things to watch:

- Define `columns` outside the component, or with `useMemo` if they depend on props. The grid rebuilds its columns whenever
  the array changes. The same goes for `rows`: do not build the array inside the component on every render.
- Declare the row with `type`, not `interface`; TypeScript rejects an `interface` here.

The grid is as tall as its rows. For a fixed header with rows scrolling below it, give the grid a height with `className`
(a Tailwind class such as `h-96`, or a class of your own).

`useClientGridState` takes options, all read once on the first render:

```tsx
const gridState = useClientGridState<Person>({
   initialSorting: { id: 'name', desc: false },
   initialFilters: { score: { min: 50, max: 100 } },
   pageSize: 50,
   // Keeps the filters in localStorage after the page is closed:
   persist: { key: 'people', columns },
});
```

## Columns

| Field      | Type                           | Notes                                                                       |
| ---------- | ------------------------------ | --------------------------------------------------------------------------- |
| `id`       | `string`                       | Required. A field of the row, or any name if `accessor` is given            |
| `header`   | `string`                       | Required                                                                    |
| `accessor` | `(row) => unknown`             | Value for sorting, filtering and the default text, when it is not `row[id]` |
| `cell`     | `(row) => ReactNode`           | What the cell shows                                                         |
| `filter`   | object                         | Adds a filter button to the header, see [Filters](#filters)                 |
| `width`    | `number`                       | In px, default 160                                                          |
| `grow`     | `boolean`                      | Takes the space left over; `width` becomes the minimum                      |
| `align`    | `'start' \| 'center' \| 'end'` | Default `start`                                                             |
| `sortable` | `boolean`                      | Default `true`                                                              |
| `hideable` | `boolean`                      | Default `true`; `false` stops the user from hiding the column               |

Without `cell`, text, numbers, booleans (Yes / No) and lists of them are shown as text. Dates and objects need a `cell`:

```tsx
import { EmptyCell, type DataGridColumn } from '@kasimpasaoglu/react-autotable';

type Order = { id: string; customer: { name: string }; total: number; paidAt: string | null };

const orderColumns: DataGridColumn<Order>[] = [
   { id: 'customer', header: 'Customer', accessor: (row) => row.customer.name, grow: true },
   { id: 'total', header: 'Total', align: 'end', cell: (row) => `€${row.total.toFixed(2)}` },
   {
      id: 'paidAt',
      header: 'Paid',
      cell: (row) => (row.paidAt ? new Date(row.paidAt).toLocaleDateString() : <EmptyCell />),
   },
];
```

`EmptyCell` draws a muted dash.

## Filters

`filter.type` decides the input and, in `client` mode, how rows are matched:

| `type`        | Extra fields                 | Filter value                                | A row matches when                    |
| ------------- | ---------------------------- | ------------------------------------------- | ------------------------------------- |
| `text`        |                              | `string`                                    | it contains the text (case and accents ignored) |
| `select`      | `options`                    | `string`                                    | it equals the choice                  |
| `multiSelect` | `options`                    | `string[]`                                  | it equals one of the choices          |
| `boolean`     |                              | `boolean`                                   | it equals the choice                  |
| `numberRange` | `min`, `max`, `formatValue?` | `{ min: number, max: number }`              | the number is within the range        |
| `dateRange`   |                              | `{ startDate, endDate }`, ISO text or `null` | the date is within the range          |

```tsx
const personFilters: DataGridColumn<Person>[] = [
   {
      id: 'city',
      header: 'City',
      filter: {
         type: 'multiSelect',
         options: [
            { value: 'London', label: 'London' },
            { value: 'New York', label: 'New York' },
         ],
      },
   },
   {
      id: 'score',
      header: 'Score',
      filter: { type: 'numberRange', min: 0, max: 100, formatValue: (value) => `${value}%` },
   },
   {
      id: 'name',
      header: 'Name',
      // Your own rule instead of the one of the type:
      filter: { type: 'text', match: (row, value) => typeof value === 'string' && row.name.startsWith(value) },
   },
];
```

The slider of `numberRange` moves in whole numbers, and an end left at its limit is open: with `max: 100`, 100 also matches
larger numbers. `dateRange` ends are the start and end of the day in the user's time zone, as UTC ISO text.

### Options from an API

`options` can also be a TanStack Query. It runs when the filter needs it:

```tsx
import { queryOptions, type QueryKey } from '@tanstack/react-query';
import type { DataGridColumn, InputOption } from '@kasimpasaoglu/react-autotable';

const cityOptions = queryOptions<InputOption[], Error, InputOption[], QueryKey>({
   queryKey: ['city-options'],
   queryFn: async () => (await fetch('/api/cities')).json(),
});

const cityColumn: DataGridColumn<Person> = { id: 'city', header: 'City', filter: { type: 'select', options: cityOptions } };
```

Write the four type parameters as shown; without them TypeScript rejects the query.

### Counter cards

`DataGridFilterTally` draws a card per value above the grid; pressing a card sets the filter of that column, which must be
of type `select`. `stripeClassName` is a class with a background colour.

```tsx
<DataGridFilterTally
   columnId="city"
   items={[
      { value: 'London', label: 'London', count: 12, stripeClassName: 'bg-primary' },
      { value: 'New York', label: 'New York', count: 7, stripeClassName: 'bg-destructive' },
   ]}
   filters={gridState.filters}
   onFiltersChange={gridState.onFiltersChange}
/>
```

## Data from a server

If the API returns one page at a time, `rows` holds only that page, and your request does the sorting and filtering:

| `mode`   | `rows`       | Footer               | Also required |
| -------- | ------------ | -------------------- | ------------- |
| `client` | all the data | page numbers         |               |
| `server` | one page     | page numbers         | `rowCount`    |
| `cursor` | one page     | previous / next only | `pageInfo`    |

### Page numbers

`useClientGridState` works here too; put its state in the request:

```tsx
import { DataGrid, useClientGridState } from '@kasimpasaoglu/react-autotable';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

const noRows: Person[] = [];

export const ServerPeople = () => {
   const gridState = useClientGridState<Person>();
   const { sorting, filters, pagination } = gridState;
   const { data, isPending, isError, refetch } = useQuery({
      queryKey: ['people', sorting, filters, pagination],
      // Your request. `pageIndex` starts at 0, `sorting` is `{ id, desc }` or `null`.
      queryFn: () => fetchPeople({ sorting, filters, page: pagination.pageIndex + 1, pageSize: pagination.pageSize }),
      // Keeps the old rows on screen while the next page loads:
      placeholderData: keepPreviousData,
   });

   return (
      <DataGrid
         gridId="people"
         mode="server"
         rows={data?.rows ?? noRows}
         rowCount={data?.total}
         loading={isPending}
         error={isError}
         onRetry={() => void refetch()}
         columns={columns}
         getRowId={(row) => row.id}
         {...gridState}
      />
   );
};
```

`filters` is an object with the column id as key, e.g. `{ name: 'ada', score: { min: 50, max: 100 } }`. Columns without an
active filter are not in it.

### Cursors

For APIs without page numbers, such as GraphQL connections, use `mode="cursor"` with `useCursorGridState`. `pageInfo` is the
`PageInfo` of the response; `rowCount` is optional.

```tsx
export const CursorPeople = () => {
   const gridState = useCursorGridState({ pageSize: 25 });
   const { sorting, filters, pagination } = gridState;
   const { pageSize, after, before } = pagination;
   const page = before ? { last: pageSize, before } : { first: pageSize, after };

   const { data, isPending } = useQuery({
      queryKey: ['people', sorting, filters, pagination],
      queryFn: () => fetchConnection({ sorting, filters, ...page }),
      placeholderData: keepPreviousData,
   });

   return (
      <DataGrid
         gridId="people"
         mode="cursor"
         rows={data?.nodes ?? noRows}
         pageInfo={data?.pageInfo}
         rowCount={data?.totalCount}
         loading={isPending}
         columns={columns}
         getRowId={(row) => row.id}
         {...gridState}
      />
   );
};
```

### State in the URL

With the state in the URL, a filtered list can be shared as a link and the Back button works. These helpers replace the
state hook in `client` and `server` mode. With TanStack Router:

```tsx
import { createFileRoute } from '@tanstack/react-router';
import { useMemo } from 'react';
import { DataGrid, dataGridSearchHandlers, dataGridStateFromSearch, parseDataGridSearch } from '@kasimpasaoglu/react-autotable';

export const Route = createFileRoute('/people')({
   validateSearch: (search: Record<string, unknown>) => parseDataGridSearch(search, columns),
   component: PeoplePage,
});

function PeoplePage() {
   const search = Route.useSearch();
   const navigate = Route.useNavigate();
   const state = useMemo(() => dataGridStateFromSearch(search, columns), [search]);
   const handlers = dataGridSearchHandlers(columns, (next, { replace }) => {
      void navigate({ search: (current) => ({ ...current, ...next }), replace });
   });

   return (
      <DataGrid gridId="people" mode="client" rows={people} columns={columns} getRowId={(row) => row.id} {...state} {...handlers} />
   );
}
```

`parseDataGridSearch` drops values that do not fit the columns. If the grid has its own `pageSizes`, pass the same list as
the last argument of all three functions.

## Row click, actions and selection

```tsx
import { useState } from 'react';
import { DataGrid, useClientGridState, type RowAction } from '@kasimpasaoglu/react-autotable';

const getRowActions = (row: Person): RowAction[] => [
   { label: 'Edit', onSelect: () => console.log('edit', row.id) },
   { label: 'Delete', variant: 'destructive', onSelect: () => console.log('delete', row.id) },
];

export const SelectablePeople = () => {
   const gridState = useClientGridState<Person>();
   const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());

   return (
      <DataGrid
         gridId="people"
         mode="client"
         rows={people}
         columns={columns}
         getRowId={(row) => row.id}
         onRowClick={(row) => console.log('open', row.id)}
         getRowActions={getRowActions}
         selection={{ selectedIds, onSelectionChange: setSelectedIds }}
         toolbarActions={selectedIds.size > 0 && <button type="button">Export {selectedIds.size}</button>}
         {...gridState}
      />
   );
};
```

- `onRowClick` also runs with Enter on a focused row. Clicks on buttons and links in a cell do not count as row clicks; mark
  other areas with the attribute `data-row-click-ignore`.
- `getRowActions` adds a menu button at the end of each row. An action can also have an `icon` and be `disabled`. Leave an
  action out of the list to hide it.
- `selection` adds a checkbox column, in `client` mode only. The box in the header selects all filtered rows, on every page.
  When you delete rows, remove their ids from the set yourself.
- `toolbarActions` is the place for your own buttons above the table.

## Columns the user can move, resize and hide

`useGridLayout` saves the order, the widths and the hidden columns in `localStorage`:

```tsx
import { DataGrid, useClientGridState, useGridLayout } from '@kasimpasaoglu/react-autotable';

// Outside the component, like `columns`:
const columnIds = columns.map((column) => column.id);
const visibleAtFirst = ['name', 'score'];

export const AdjustablePeople = () => {
   const gridState = useClientGridState<Person>();
   const layout = useGridLayout('people', columnIds, visibleAtFirst);

   return (
      <DataGrid
         gridId="people"
         mode="client"
         rows={people}
         columns={columns}
         getRowId={(row) => row.id}
         hiddenColumns={layout.hidden}
         onHiddenColumnsChange={layout.setHidden}
         columnOrder={layout.order}
         onColumnOrderChange={layout.setOrder}
         columnWidths={layout.widths}
         onColumnWidthsChange={layout.setWidths}
         onLayoutReset={layout.reset}
         {...gridState}
      />
   );
};
```

Each pair turns on one feature, so leave out what you do not want: the hidden pair adds the column menu, the order pair lets
headers be dragged (or moved with Alt+←/→), the width pair lets header edges be dragged. To show all columns at first, pass
`columnIds` as the third argument. The filter and sorting of a hidden column are not applied.

## Your own filter inputs

A column can draw its own input. The grid keeps the popover, the buttons and the matching:

```tsx
const customColumn: DataGridColumn<Person> = {
   id: 'name',
   header: 'Name',
   filter: {
      type: 'text',
      renderInput: ({ label, value, onChange }) => (
         <input aria-label={label} value={value ?? ''} onChange={(event) => onChange(event.target.value)} />
      ),
   },
};
```

| Given to `renderInput` | Notes                                                                     |
| ---------------------- | ------------------------------------------------------------------------- |
| `label`                | Text for the input                                                        |
| `value`                | Current value, `undefined` when empty; its shape depends on the type      |
| `onChange(value)`      | Changes the draft; the user confirms with "Apply", Enter or a click outside |
| `onApply(value)`       | Writes the value at once and closes the popover                           |
| `options`, `disabled`  | For `select` and `multiSelect`; `disabled` if the options failed to load   |
| `min`, `max`           | For `numberRange`                                                         |

`renderInput` is a plain function. If the input needs hooks, put them in a component and return that component. To replace
an input in every grid, pass it once by type: `<DataGridProvider filterInputs={{ text: …, dateRange: … }}>`.

## Language, icons and storage

`DataGridProvider` is optional. Put it around the app to change the defaults; it covers the inputs too, so
`InputsProvider` is not needed.

```tsx
import { DataGridProvider, tr } from '@kasimpasaoglu/react-autotable';

<DataGridProvider locale={tr} icons={{ filter: MyFilterIcon }} storagePrefix="my-app">
   <App />
</DataGridProvider>;
```

- `locale`: `en` (default) or `tr`. It sets the texts, the date and number formats and the sorting order.
- `icons`: components that accept `className`. The names are listed in the `DataGridIcons` type.
- `storagePrefix`: start of the `localStorage` keys, default `react-autotable`. Set it if two apps share a domain.
- `filterInputs`: see [Your own filter inputs](#your-own-filter-inputs).

To change single texts or formats, start from an existing language:

```tsx
import { en, type DataGridLocale } from '@kasimpasaoglu/react-autotable';

const locale: DataGridLocale = {
   ...en,
   dateFormat: 'DD/MM/YYYY',
   datePlaceholder: 'DD/MM/YYYY',
   grid: { ...en.grid, columns: 'Fields', empty: 'Nothing here yet.' },
};
```

## Colours and dark mode

Colours are the [shadcn/ui variables](https://ui.shadcn.com/docs/theming) (`--card`, `--muted`, `--border`, `--primary`…).
An app that already has them needs nothing more. Otherwise set the ones you want to change:

```css
:root {
   --primary: rebeccapurple;
   --signal: orange;
}
```

`--signal`, `--signal-foreground` and `--signal-subtle` are not part of shadcn/ui: they colour active filters and drag
markers, and fall back to `--primary`, `--primary-foreground` and `--accent`.

Dark mode starts at an element with the class `dark`, usually `<html class="dark">`. In a Tailwind app it follows the app's
own `dark` variant.

## All grid props

| Prop                                      | Notes                                                                          |
| ----------------------------------------- | ------------------------------------------------------------------------------ |
| `gridId`, `rows`, `columns`, `getRowId`   | Required                                                                       |
| `mode`                                    | Required: `client`, `server` or `cursor`                                       |
| `sorting`, `onSortingChange`              | Required, from the state hook                                                  |
| `pagination`, `onPaginationChange`        | Required, from the state hook                                                  |
| `filters`, `onFiltersChange`              | From the state hook; without `onFiltersChange` there are no filter buttons     |
| `rowCount`                                | Total number of records; required in `server` mode, optional in `cursor` mode  |
| `pageInfo`                                | Required in `cursor` mode                                                      |
| `pageSizes`                               | Default `[25, 50, 100]`                                                        |
| `loading`                                 | Draws placeholder rows; set it only while there is no data yet                 |
| `error`, `onRetry`                        | Shows an error instead of the rows, and a retry button if `onRetry` is given   |
| `emptyMessage`                            | Text when there are no rows                                                    |
| `onRowClick`, `getRowActions`, `selection` | See [Row click, actions and selection](#row-click-actions-and-selection)      |
| `getRowClassName`                         | Extra class for a row: `(row) => string \| undefined`                          |
| `toolbarActions`                          | Your own buttons above the table                                               |
| `hiddenColumns`, `columnOrder`, `columnWidths` and their `on…Change`, `onLayoutReset` | See [Columns the user can move, resize and hide](#columns-the-user-can-move-resize-and-hide) |
| `className`                               | Goes to the outer element, e.g. for a height                                   |

## License

MIT
