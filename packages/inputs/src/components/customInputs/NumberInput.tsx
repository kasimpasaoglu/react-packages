import { NumberField } from '@base-ui/react/number-field';
import { useId } from 'react';
import { Input } from '../ui/input';
import { useInputsConfig } from '../../lib/config';
import { cn } from '../../lib/utils';
import { InputField } from './InputField';
import { boxInputClassName, boxTextVariants, hasErrors, leaveInputOnEnter, type InputBaseProps } from './utils';

export type NumberInputProps = InputBaseProps & {
   /** The number; `null` when empty (`undefined` also counts as empty). */
   value: number | null | undefined;
   /** Called when focus leaves the box; `null` if the box was cleared. */
   onChange: (value: number | null) => void;
   placeholder?: string;
   /** Minimum decimal places shown (default 0, so `120.5` stays as typed). */
   minFractionDigits?: number;
   /** Maximum decimal places; extra ones are rounded when focus leaves the box (default 4). */
   maxFractionDigits?: number;
   /** Bounds; a value outside them is clamped when the box loses focus. */
   min?: number;
   max?: number;
};

/**
 * General number input (Base UI NumberField). Decimal and thousands separators follow the locale's `code`; letters cannot
 * be typed. On leaving the box, thousands separators are added and the value is rounded to `maxFractionDigits`. The
 * value is written to the form on leaving the box, not on every keystroke. Enter does not submit the form, it moves to
 * the next input (`leaveInputOnEnter`).
 */
export const NumberInput = ({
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
   value,
   onChange,
   // An empty placeholder is still set: label floating is read from `:placeholder-shown`.
   placeholder = ' ',
   minFractionDigits = 0,
   maxFractionDigits = 4,
   min,
   max,
}: NumberInputProps) => {
   const { locale } = useInputsConfig();
   const generatedId = useId();
   const inputId = id ?? generatedId;
   // `undefined` would make NumberField uncontrolled; an empty value is always passed as `null`.
   const current = value ?? null;

   const commit = (next: number | null) => {
      if (next !== current) onChange(next);
   };

   const format: Intl.NumberFormatOptions = { minimumFractionDigits: minFractionDigits, maximumFractionDigits: maxFractionDigits };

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
         <NumberField.Root
            id={inputId}
            name={name}
            disabled={disabled}
            locale={locale.code}
            format={format}
            min={min}
            max={max}
            value={current}
            onValueCommitted={(next) => commit(next)}
            // Base UI runs the outer handler before the inner one: on the Input it would validate the old value, before
            // the commit on blur. On Root it arrives by bubbling, after the commit.
            onBlur={onBlur}
            className="flex h-full min-w-0 flex-1"
         >
            <NumberField.Input
               placeholder={placeholder}
               aria-invalid={hasErrors(errors)}
               render={<Input className={cn(boxInputClassName, boxTextVariants({ size }), 'tabular-nums')} />}
               onKeyDown={leaveInputOnEnter}
            />
         </NumberField.Root>
      </InputField>
   );
};
