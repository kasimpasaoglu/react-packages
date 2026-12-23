import { cva } from 'class-variance-authority';
import { useId } from 'react';
import { useInputsConfig } from '../../lib/config';
import { ChevronDownIcon } from '../../lib/icons';
import type { InputOption } from '../../lib/types/option';
import { cn } from '../../lib/utils';
import {
   Combobox,
   ComboboxChip,
   ComboboxChips,
   ComboboxChipsInput,
   ComboboxContent,
   ComboboxEmpty,
   ComboboxItem,
   ComboboxList,
   ComboboxValue,
   useComboboxAnchor,
} from '../ui/combobox';
import { InputField } from './InputField';
import { boxTextVariants, filterByFoldedLabel, hasErrors, toComboboxItems, type InputBaseProps } from './utils';

type MultiSelectProps<T extends string> = InputBaseProps & {
   options: readonly InputOption<T>[];
   value: T[];
   onChange: (value: T[]) => void;
   /** Text shown in the box on focus while nothing is selected. */
   placeholder?: string;
};

// The box grows downwards with the chips; empty or with one row, its height is that of `size` (`InputField`: 36 / 44 /
// 50px). The chip row (26px) and the arrow icon (16px) are centred within this height on the first row.
const chipsVariants = cva(
   'w-full gap-1.5 border-0 bg-transparent pr-10 pl-2.5 focus-within:ring-0 has-aria-invalid:ring-0 has-data-[slot=combobox-chip]:pl-2.5 dark:bg-transparent',
   {
      variants: { size: { sm: 'min-h-9 py-1.25', md: 'min-h-11 py-2.25', lg: 'min-h-12.5 py-3' } },
      defaultVariants: { size: 'md' },
   },
);

const chevronVariants = cva(
   'pointer-events-none absolute right-3 size-4 text-muted-foreground transition-transform in-[[data-slot=input-box]:has([aria-expanded=true])]:rotate-180 motion-reduce:transition-none',
   {
      variants: { size: { sm: 'top-2.5', md: 'top-3.5', lg: 'top-4.25' } },
      defaultVariants: { size: 'md' },
   },
);

/**
 * Multiple selection (shadcn Combobox + chips). Selected items show as chips in the box and are removed with the cross on
 * the chip; typing searches the list, ignoring case and accents. The box grows to new rows as needed.
 */
export const MultiSelect = <T extends string>({
   label,
   name,
   id,
   className,
   size,
   boxClassName,
   disabled,
   errors,
   description,
   onBlur,
   options,
   value,
   onChange,
   placeholder,
}: MultiSelectProps<T>) => {
   const { locale } = useInputsConfig();
   const generatedId = useId();
   const inputId = id ?? generatedId;
   const anchor = useComboboxAnchor();
   const labelOf = (selected: T) => options.find((option) => option.value === selected)?.label ?? selected;
   // With chips present the placeholder is hidden; `filled` keeps the label up then.
   let inputPlaceholder: string | undefined;
   if (value.length === 0) inputPlaceholder = placeholder ?? locale.inputs.select;

   return (
      <InputField
         label={label}
         htmlFor={inputId}
         className={className}
         errors={errors}
         description={description}
         disabled={disabled}
         filled={value.length > 0}
         size={size}
         boxClassName={cn('h-auto', boxClassName)}
      >
         <Combobox
            multiple
            autoHighlight
            items={toComboboxItems(options)}
            name={name}
            disabled={disabled}
            filter={filterByFoldedLabel}
            value={value}
            onValueChange={onChange}
         >
            <ComboboxChips ref={anchor} className={chipsVariants({ size })}>
               <ComboboxValue>
                  {(selectedValues: T[]) => (
                     <>
                        {selectedValues.map((selected) => (
                           <ComboboxChip
                              key={selected}
                              className="h-6.5 gap-0.5 rounded-md border border-primary/40 bg-primary/15 pl-2.25 text-sm font-semibold"
                           >
                              {labelOf(selected)}
                           </ComboboxChip>
                        ))}
                        <ComboboxChipsInput
                           id={inputId}
                           placeholder={inputPlaceholder}
                           disabled={disabled}
                           aria-invalid={hasErrors(errors)}
                           onBlur={onBlur}
                           className={cn(
                              'h-6.5 min-w-20 px-0.5 font-medium placeholder:text-transparent field-active:placeholder:text-muted-foreground',
                              boxTextVariants({ size }),
                           )}
                        />
                     </>
                  )}
               </ComboboxValue>
            </ComboboxChips>
            <ChevronDownIcon aria-hidden className={chevronVariants({ size })} />
            <ComboboxContent anchor={anchor} className="rounded-xl shadow-lg">
               <ComboboxEmpty>{locale.inputs.noResults}</ComboboxEmpty>
               <ComboboxList>
                  {(option: InputOption<T>) => (
                     <ComboboxItem key={option.value} value={option.value} className="min-h-9.5 pl-2.5">
                        {option.label}
                     </ComboboxItem>
                  )}
               </ComboboxList>
            </ComboboxContent>
         </Combobox>
      </InputField>
   );
};
