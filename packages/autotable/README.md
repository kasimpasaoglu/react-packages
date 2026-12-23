# @kasimpasaoglu/react-autotable

Data grid for React 19: sorting, column filters, pagination, row selection, row actions, and columns the user can move,
resize and hide. Work in progress, not published yet.

## Setup

```sh
npm install @kasimpasaoglu/react-autotable @tanstack/react-query
```

The app needs a TanStack Query `QueryClientProvider` only if a filter loads its options with a query.

### Styles

Without Tailwind, import the finished CSS once:

```ts
import '@kasimpasaoglu/react-autotable/styles.css';
```

With Tailwind CSS 4, let Tailwind generate the classes instead:

```css
@import 'tailwindcss';
@import '@kasimpasaoglu/react-autotable/tailwind.css';
/* Only if the app does not have the shadcn/ui colour variables: */
@import '@kasimpasaoglu/react-autotable/theme.css';
```

Colours are the shadcn/ui variables (`--card`, `--muted`, `--border`, `--primary`…); set them to change the look. Three more
are optional: `--signal`, `--signal-foreground` and `--signal-subtle` colour active filters and drag markers, and fall back
to `--primary`, `--primary-foreground` and `--accent`. Dark mode starts at an element with the class `dark`; in a Tailwind app
it follows the app's own `dark` variant.

## Usage

```tsx
import { DataGrid, useClientGridState, type DataGridColumn } from '@kasimpasaoglu/react-autotable';

type Person = { id: string; name: string; city: string; score: number };

// Outside the component: the grid needs the same `columns` array on every render.
const columns: DataGridColumn<Person>[] = [
   { id: 'name', header: 'Name', filter: { type: 'text' } },
   { id: 'city', header: 'City', filter: { type: 'multiSelect', options: [{ value: 'Berlin', label: 'Berlin' }] } },
   { id: 'score', header: 'Score', align: 'end', filter: { type: 'numberRange', min: 0, max: 100 } },
];

const getRowId = (row: Person) => row.id;

export const People = ({ people }: { people: Person[] }) => {
   const gridState = useClientGridState<Person>();
   return <DataGrid gridId="people" mode="client" rows={people} columns={columns} getRowId={getRowId} {...gridState} />;
};
```

### Modes

| `mode`   | `rows`            | Footer               | State hook                                                         |
| -------- | ----------------- | -------------------- | ------------------------------------------------------------------ |
| `client` | all the data      | page numbers         | `useClientGridState`                                               |
| `server` | current page      | page numbers         | your own, or the URL with `validateDataGridSearch` and its helpers |
| `cursor` | current page      | previous / next only | `useCursorGridState`                                               |

`cursor` is for APIs without page numbers, such as GraphQL connections. `pageInfo` is the `PageInfo` of the response:

```tsx
const gridState = useCursorGridState({ pageSize: 25 });
const { pageSize, after, before } = gridState.pagination;
const variables = before ? { last: pageSize, before } : { first: pageSize, after };
// …run the query with `variables`
<DataGrid mode="cursor" pageInfo={data?.people.pageInfo} rowCount={data?.people.totalCount} {...gridState} /* … */ />;
```

### Your own filter inputs

A column can draw its own input. The grid keeps the popover, "Apply" / "Clear", the chip and the matching:

```tsx
filter: {
   type: 'text',
   renderInput: ({ label, value, onChange }) => <MyInput label={label} value={value ?? ''} onChange={onChange} />,
}
```

`onChange` edits the draft, `onApply` writes the value at once and closes the popover. `renderInput` is a plain function: call
hooks inside the component it returns. To replace the inputs of every grid, pass them once by filter type with
`<DataGridProvider filterInputs={{ text: …, dateRange: … }}>`.

### Language, icons and storage

```tsx
import { DataGridProvider, tr } from '@kasimpasaoglu/react-autotable';

<DataGridProvider locale={tr} icons={{ filter: MyFilterIcon }} storagePrefix="my-app">
   <App />
</DataGridProvider>;
```

- `locale`: `en` (default) and `tr` are included. Override single texts or the date format with
  `{ ...en, dateFormat: 'DD/MM/YYYY', grid: { ...en.grid, columns: 'Fields' } }`. Sorting follows the language too.
- `icons`: any component that accepts `className`.
- `storagePrefix`: start of the `localStorage` keys that `useGridLayout` and `useClientGridState({ persist })` write.

## License

MIT
