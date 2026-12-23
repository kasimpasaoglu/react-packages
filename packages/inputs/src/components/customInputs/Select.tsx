import { SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue, Select as ShadcnSelect } from '../ui/select';
import { useInputsConfig } from '../../lib/config';
import type { InputOption } from '../../lib/types/option';
import { cn } from '../../lib/utils';
import { useId, useState } from 'react';
import { InputField } from './InputField';
import { boxTextVariants, hasErrors, type InputBaseProps } from './utils';

type SelectProps<T extends string> = InputBaseProps & {
   options: readonly InputOption<T>[];
   /** Selected value; `null` when empty. A value not among the options shows as empty. */
   value: T | null;
   onChange: (value: T) => void;
   /** Text shown in the box when nothing is selected. */
   placeholder?: string;
   /** Extra class of the box (trigger), for layout tweaks such as a dark surface or a touch-friendly height. */
   triggerClassName?: string;
   /** Extra class of the list items (e.g. a 44px touch height on mobile). */
   itemClassName?: string;
};

/**
 * Labelled dropdown list (no search; for that see `SearchableSelect`). `onBlur` is not called when the list opens, only
 * when it closes or focus leaves the box while it is closed: calling it on open would validate the empty value and the
 * error would stay after selecting.
 */
export const Select = <T extends string>({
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
   triggerClassName,
   itemClassName,
}: SelectProps<T>) => {
   const { locale } = useInputsConfig();
   const generatedId = useId();
   const inputId = id ?? generatedId;
   const [open, setOpen] = useState(false);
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
         filled={selected !== null}
      >
         <ShadcnSelect
            items={options}
            name={name}
            disabled={disabled}
            value={selected}
            onValueChange={(next) => {
               if (next !== null) onChange(next);
            }}
            open={open}
            onOpenChange={(nextOpen) => {
               setOpen(nextOpen);
               if (!nextOpen) onBlur?.();
            }}
         >
            <SelectTrigger
               id={inputId}
               aria-invalid={hasErrors(errors)}
               className={cn(
                  // Fills the box; border and ring belong to the box. The placeholder shows only on focus or while the
                  // list is open.
                  'size-full rounded-lg border-0 bg-transparent px-3 font-medium focus-visible:ring-0 aria-invalid:ring-0 data-placeholder:text-transparent data-[size=default]:h-full dark:bg-transparent dark:hover:bg-transparent field-active:data-placeholder:text-muted-foreground [&_svg]:transition-transform data-popup-open:[&_svg]:rotate-180',
                  boxTextVariants({ size }),
                  triggerClassName,
               )}
               onBlur={() => {
                  if (!open) onBlur?.();
               }}
            >
               <SelectValue placeholder={placeholder ?? locale.inputs.select} />
            </SelectTrigger>
            <SelectContent className="rounded-xl shadow-lg">
               <SelectGroup>
                  {options.map((option) => (
                     <SelectItem
                        key={option.value}
                        value={option.value}
                        className={cn('min-h-9.5 pl-2.5 focus:bg-primary/15 data-selected:font-semibold', itemClassName)}
                     >
                        {option.description && (
                           <span className="flex flex-col">
                              {option.label}
                              <span className="font-mono text-xs text-muted-foreground">{option.description}</span>
                           </span>
                        )}
                        {!option.description && option.label}
                     </SelectItem>
                  ))}
               </SelectGroup>
            </SelectContent>
         </ShadcnSelect>
      </InputField>
   );
};
