import {
   columnFilterMatches,
   DataGrid,
   DataGridProvider,
   en,
   tr,
   useClientGridState,
   useCursorGridState,
   useGridLayout,
   type DataGridColumn,
   type DataGridOptionsInputProps,
   type RowAction,
} from '@kasimpasaoglu/react-autotable';
import { ColorInput, DateRangePicker, type ColorFormat, type DateRangeValue } from '@kasimpasaoglu/react-inputs';
import { useState } from 'react';
import { createPortal } from 'react-dom';

type Person = {
   id: string;
   name: string;
   city: string;
   status: string;
   vip: boolean;
   score: number;
   createdAt: string;
};

const names = ['Ada Lovelace', 'Alan Turing', 'Grace Hopper', 'Linus Torvalds', 'Margaret Hamilton', 'Dennis Ritchie', 'Barbara Liskov'];
const cities = ['Ankara', 'Berlin', 'London', 'New York', 'Tokyo'];
const statuses = ['Active', 'Pending', 'Passive'];

const people: Person[] = Array.from({ length: 250 }, (_, index) => ({
   id: String(index + 1),
   name: `${names[index % names.length]} ${index + 1}`,
   city: cities[(index * 3) % cities.length]!,
   status: statuses[(index * 5) % statuses.length]!,
   vip: index % 3 === 0,
   score: (index * 37) % 101,
   createdAt: new Date(Date.UTC(2026, 0, 5, 9 + index * 31)).toISOString(),
}));

const toOptions = (values: string[]) => values.map((value) => ({ value, label: value }));

/** Custom filter input whose list opens in its own portal, like the selects of most UI libraries. */
const CitySelect = ({ label, value, onChange, options }: DataGridOptionsInputProps<string>) => {
   const [open, setOpen] = useState(false);
   return (
      <>
         <button type="button" className="rounded-md border-2 border-dashed p-2 text-left text-sm" onClick={() => setOpen(!open)}>
            Custom {label}: {value ?? '-'}
         </button>
         {open &&
            createPortal(
               <ul className="fixed right-4 bottom-4 z-100 rounded-md border bg-popover p-2 text-sm">
                  {options.map((option) => (
                     <li key={option.value}>
                        <button
                           type="button"
                           className="p-1"
                           onClick={() => {
                              onChange(option.value);
                              setOpen(false);
                           }}
                        >
                           {option.label}
                        </button>
                     </li>
                  ))}
               </ul>,
               document.body,
            )}
      </>
   );
};

// Module level: the grid needs a stable `columns` reference.
const columns: DataGridColumn<Person>[] = [
   { id: 'name', header: 'Name', width: 220, filter: { type: 'text' } },
   { id: 'city', header: 'City', filter: { type: 'multiSelect', options: toOptions(cities) } },
   { id: 'status', header: 'Status', filter: { type: 'select', options: toOptions(statuses) } },
   { id: 'vip', header: 'VIP', width: 110, filter: { type: 'boolean' } },
   { id: 'score', header: 'Score', width: 110, align: 'end', filter: { type: 'numberRange', min: 0, max: 100 } },
   {
      id: 'createdAt',
      header: 'Created',
      cell: (row) => new Date(row.createdAt).toLocaleDateString(),
      filter: { type: 'dateRange' },
   },
];

const columnIds = columns.map((column) => column.id);

const cursorColumns = columns.map((column): DataGridColumn<Person> => {
   if (column.id !== 'city') return column;
   return { ...column, filter: { type: 'select', options: toOptions(cities), renderInput: (props) => <CitySelect {...props} /> } };
});

const getRowId = (row: Person) => row.id;

const getRowActions = (row: Person): RowAction[] => [{ label: 'Log to console', onSelect: () => console.log(row) }];

const ClientGrid = () => {
   const gridState = useClientGridState<Person>({ persist: { key: 'demo', columns } });
   const layout = useGridLayout('demo', columnIds, columnIds);
   const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());

   return (
      <DataGrid
         gridId="demo"
         mode="client"
         className="min-h-0 flex-1"
         rows={people}
         columns={columns}
         getRowId={getRowId}
         getRowActions={getRowActions}
         selection={{ selectedIds, onSelectionChange: setSelectedIds }}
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

/** Plays the server: rows are paged by cursor (here the row id), only filtering is implemented. */
const CursorGrid = () => {
   const gridState = useCursorGridState({ pageSize: 10 });
   const { filters, pagination } = gridState;

   const matching = people.filter((row) =>
      cursorColumns.every((column) => filters[column.id] === undefined || columnFilterMatches(column, row, filters[column.id]!)),
   );
   let start = 0;
   if (pagination.after) start = matching.findIndex((row) => row.id === pagination.after) + 1;
   if (pagination.before) start = Math.max(matching.findIndex((row) => row.id === pagination.before) - pagination.pageSize, 0);
   const rows = matching.slice(start, start + pagination.pageSize);

   return (
      <DataGrid
         gridId="demo-cursor"
         mode="cursor"
         className="min-h-0 flex-1"
         rows={rows}
         columns={cursorColumns}
         getRowId={getRowId}
         pageSizes={[10, 20]}
         rowCount={matching.length}
         pageInfo={{
            hasPreviousPage: start > 0,
            hasNextPage: start + pagination.pageSize < matching.length,
            startCursor: rows[0]?.id,
            endCursor: rows.at(-1)?.id,
         }}
         {...gridState}
      />
   );
};

const ColorField = ({ format }: { format: ColorFormat }) => {
   const [color, setColor] = useState('');
   const [errors, setErrors] = useState<{ message: string }[]>([]);
   return (
      <ColorInput
         label={`Color (${format})`}
         format={format}
         value={color}
         onChange={setColor}
         onBlur={() => setErrors(color === '' ? [{ message: 'Required' }] : [])}
         errors={errors}
         description={`Value: ${color || '-'}`}
      />
   );
};

const Inputs = () => {
   const [range, setRange] = useState<DateRangeValue>({ startDate: null, endDate: null });
   return (
      <form className="flex max-w-sm flex-col gap-5">
         <ColorField format="hex" />
         <ColorField format="rgb" />
         <ColorField format="hsl" />
         <ColorInput label="Disabled" disabled size="sm" value="#3b82f6" onChange={() => {}} />
         <DateRangePicker label="Created" value={range} onChange={setRange} />
      </form>
   );
};

const StarIcon = ({ className }: { className?: string }) => (
   <span className={className} aria-hidden>
      ★
   </span>
);

export const App = () => {
   const [turkish, setTurkish] = useState(false);
   const [cursor, setCursor] = useState(false);
   const [inputs, setInputs] = useState(false);
   const [customIcon, setCustomIcon] = useState(false);

   return (
      <DataGridProvider locale={turkish ? tr : en} storagePrefix="grid-demo" icons={customIcon ? { filter: StarIcon } : undefined}>
         <main className="flex h-dvh flex-col gap-3 p-6">
            <div className="flex gap-4 text-sm underline">
               <button type="button" onClick={() => document.documentElement.classList.toggle('dark')}>
                  Toggle dark mode
               </button>
               <button type="button" onClick={() => setTurkish(!turkish)}>
                  Toggle Turkish
               </button>
               <button type="button" onClick={() => setCursor(!cursor)}>
                  Toggle cursor mode
               </button>
               <button type="button" onClick={() => setCustomIcon(!customIcon)}>
                  Toggle custom icon
               </button>
               <button type="button" onClick={() => setInputs(!inputs)}>
                  Toggle inputs
               </button>
            </div>
            {inputs && <Inputs />}
            {!inputs && (cursor ? <CursorGrid /> : <ClientGrid />)}
         </main>
      </DataGridProvider>
   );
};
