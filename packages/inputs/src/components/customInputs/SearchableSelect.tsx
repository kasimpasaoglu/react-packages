import { useId } from 'react';
import { useInputsConfig } from '../../lib/config';
import type { InputOption } from '../../lib/types/option';
import { cn } from '../../lib/utils';
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '../ui/combobox';
import { InputField } from './InputField';
import { boxGroupClassName, boxGroupTextVariants, filterByFoldedLabel, hasErrors, toComboboxItems, type InputBaseProps } from './utils';

type SearchableSelectProps<T extends string> = InputBaseProps & {
   options: readonly InputOption<T>[];
   /** Selected value; `null` when empty. A value not among the options shows as empty. */
   value: T | null;
   /** `null` when cleared. */
   onChange: (value: T | null) => void;
   placeholder?: string;
};

/**
 * Single selection with type-to-search (shadcn Combobox). Searches the labels, ignoring case and accents
 * (`filterByFoldedLabel`); the cross on the right clears the selection.
 */
export const SearchableSelect = <T extends string>({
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
}: SearchableSelectProps<T>) => {
   const { locale } = useInputsConfig();
   const generatedId = useId();
   const inputId = id ?? generatedId;
   const selected = options.find((option) => option.value === value)?.value ?? null;

   return (
      <InputField
         label={label}
         htmlFor={inputId}
         className={className}
         size={size}
         boxClassName={boxClassName}
         errors={errors}
         description={description}
         disabled={disabled}
      >
         <Combobox
            items={toComboboxItems(options)}
            name={name}
            disabled={disabled}
            filter={filterByFoldedLabel}
            value={selected}
            onValueChange={onChange}
         >
            <ComboboxInput
               id={inputId}
               placeholder={placeholder ?? locale.inputs.searchOrSelect}
               disabled={disabled}
               aria-invalid={hasErrors(errors)}
               onBlur={onBlur}
               showClear
               // The ComboboxInput class goes to the group, so the input's text and on-focus placeholder are styled
               // through the group.
               className={cn(
                  boxGroupClassName,
                  'w-full *:data-[slot=input-group-control]:h-full *:data-[slot=input-group-control]:pl-3 *:data-[slot=input-group-control]:font-medium *:data-[slot=input-group-control]:placeholder:text-transparent field-active:*:data-[slot=input-group-control]:placeholder:text-muted-foreground',
                  boxGroupTextVariants({ size }),
               )}
            />
            <ComboboxContent className="rounded-xl shadow-lg">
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
