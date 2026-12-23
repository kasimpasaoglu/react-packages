import type { DataGridFilters } from '../../lib/types/dataGridFilter';
import { cn } from '../../lib/utils';

type DataGridFilterTallyItem<TValue extends string> = {
   /** Value written to the `select` filter of the column. */
   value: TValue;
   label: string;
   count: number;
   /** Colour of the stripe on the left of the card (token class, e.g. `bg-primary`). */
   stripeClassName: string;
};

type DataGridFilterTallyProps<TValue extends string> = {
   items: readonly DataGridFilterTallyItem<TValue>[];
   /** Id of the column the cards belong to; it must have a `select` filter. */
   columnId: string;
   filters: DataGridFilters;
   onFiltersChange: (next: DataGridFilters) => void;
};

/**
 * Counter cards above the table: number of records per value. Pressing a card sets the column filter to that value,
 * pressing the selected one removes it. Cards and header filter share the grid filter, so either one marks the card.
 */
export const DataGridFilterTally = <TValue extends string>({
   items,
   columnId,
   filters,
   onFiltersChange,
}: DataGridFilterTallyProps<TValue>) => {
   const select = (value: TValue, pressed: boolean) => {
      const { [columnId]: _, ...rest } = filters;
      if (pressed) onFiltersChange(rest);
      else onFiltersChange({ ...rest, [columnId]: value });
   };

   return (
      <div data-slot="data-grid-tally" className="flex flex-wrap gap-2">
         {items.map((item) => {
            const pressed = filters[columnId] === item.value;
            return (
               <button
                  key={item.value}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => select(item.value, pressed)}
                  className={cn(
                     'flex min-w-40 cursor-pointer items-center gap-2.5 rounded-xl bg-card py-2 pr-4 pl-2.5 text-left text-card-foreground outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring',
                     pressed && 'ring-2 ring-signal',
                  )}
               >
                  <span className={cn('h-7 w-1.5 rounded-full', item.stripeClassName)} />
                  <span className="flex flex-col">
                     <span className="font-mono text-xl/none font-medium">{item.count}</span>
                     <span className="text-xs font-semibold text-muted-foreground">{item.label}</span>
                  </span>
               </button>
            );
         })}
      </div>
   );
};
