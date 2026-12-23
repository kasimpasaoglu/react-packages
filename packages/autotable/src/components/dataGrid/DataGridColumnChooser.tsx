import { useState } from 'react';
import { Checkbox } from '@kasimpasaoglu/react-inputs';
import {
   Button,
   Popover,
   PopoverContent,
   PopoverDescription,
   PopoverHeader,
   PopoverTitle,
   PopoverTrigger,
} from '@kasimpasaoglu/react-inputs/internal';
import { useDataGridConfig } from '../../lib/config';

type DataGridColumnChooserProps = {
   /** Columns in table order. */
   columns: readonly { id: string; header: string; hideable?: boolean }[];
   hidden: readonly string[];
   onChange: (hidden: string[]) => void;
   /** When given, a reset button restores visibility, order and widths. */
   onReset?: () => void;
};

/**
 * Panel that shows and hides columns. At least one stays visible: the box of the last one is locked, and so is the box of
 * a column with `hideable: false`.
 */
export const DataGridColumnChooser = ({ columns, hidden, onChange, onReset }: DataGridColumnChooserProps) => {
   const { locale, icons } = useDataGridConfig();
   const messages = locale.grid;
   const [open, setOpen] = useState(false);
   const visibleCount = columns.filter((column) => !hidden.includes(column.id)).length;

   const toggle = (columnId: string, visible: boolean) => {
      if (visible) {
         onChange(hidden.filter((id) => id !== columnId));
         return;
      }
      onChange([...hidden, columnId]);
   };

   return (
      <Popover open={open} onOpenChange={setOpen}>
         <PopoverTrigger render={<Button variant="outline" size="sm" />}>
            <icons.columns data-icon="inline-start" />
            {messages.columns}
         </PopoverTrigger>
         <PopoverContent align="end" className="w-75 gap-3 p-3">
            <PopoverHeader>
               <PopoverTitle className="font-semibold">{messages.visibleColumns}</PopoverTitle>
               <PopoverDescription className="text-xs text-pretty">
                  {messages.columnsHint}
               </PopoverDescription>
            </PopoverHeader>
            <div className="-mx-1 flex max-h-80 flex-col gap-2 overflow-y-auto px-1 py-0.5">
               {columns.map((column) => {
                  const visible = !hidden.includes(column.id);
                  return (
                     <Checkbox
                        key={column.id}
                        label={column.header}
                        checked={visible}
                        disabled={column.hideable === false || (visible && visibleCount === 1)}
                        onChange={(checked) => toggle(column.id, checked)}
                     />
                  );
               })}
            </div>
            <div className="flex items-center justify-between gap-2 border-t pt-2.5">
               {onReset && (
                  <Button variant="ghost" size="sm" onClick={onReset}>
                     <icons.resetLayout data-icon="inline-start" />
                     {messages.resetLayout}
                  </Button>
               )}
               <Button variant="outline" size="sm" className="ml-auto" onClick={() => setOpen(false)}>
                  {messages.close}
               </Button>
            </div>
         </PopoverContent>
      </Popover>
   );
};
