import { useId, type ReactNode } from 'react';
import { Checkbox as ShadcnCheckbox } from '../ui/checkbox';
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from '../ui/field';
import { cn } from '../../lib/utils';
import { checkboxBoxClassName, hasErrors, type InputBaseProps } from './utils';

type CheckboxProps = Omit<InputBaseProps, 'label' | 'boxClassName' | 'size'> & {
   /** Label to the right of the box; may be omitted, e.g. in a table cell. Can be rich content such as emphasised text. */
   label?: ReactNode;
   /** Accessible name of a box without a visible label (table cell). */
   ariaLabel?: string;
   checked: boolean;
   /** Three-state box (part of a group is checked): drawn with a minus sign. Pass `checked={false}` in this state. */
   indeterminate?: boolean;
   onChange: (checked: boolean) => void;
};

/**
 * `ui/checkbox` only draws a check mark; in the partial state the mark is hidden and a minus is drawn instead. This is
 * done here with classes so that the `ui/` file stays as upstream (`after:` is taken by the touch area, `before:` is free).
 */
const indeterminateClassName =
   'before:hidden before:h-0.5 before:w-2 before:rounded-full before:bg-current data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground data-indeterminate:before:block data-indeterminate:[&_svg]:hidden';

/** Labelled checkbox: the box on the left; label, description and error message on the right. */
export const Checkbox = ({
   label,
   ariaLabel,
   name,
   id,
   className,
   disabled,
   errors,
   description,
   onBlur,
   checked,
   indeterminate = false,
   onChange,
}: CheckboxProps) => {
   const generatedId = useId();
   const inputId = id ?? generatedId;
   const isInvalid = hasErrors(errors);
   const hasContent = Boolean(label || description || isInvalid);

   return (
      <Field orientation="horizontal" data-invalid={isInvalid} data-disabled={disabled} className={className}>
         <ShadcnCheckbox
            id={inputId}
            name={name}
            checked={checked}
            indeterminate={indeterminate}
            onCheckedChange={(next) => onChange(next)}
            disabled={disabled}
            aria-invalid={isInvalid}
            aria-label={ariaLabel}
            onBlur={onBlur}
            className={cn(checkboxBoxClassName, indeterminateClassName)}
         />
         {hasContent && (
            <FieldContent>
               {label && <FieldLabel htmlFor={inputId}>{label}</FieldLabel>}
               {description && <FieldDescription>{description}</FieldDescription>}
               {isInvalid && <FieldError errors={errors} />}
            </FieldContent>
         )}
      </Field>
   );
};
