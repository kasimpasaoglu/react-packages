import { Field, FieldDescription, FieldError, FieldLabel } from '../ui/field';
import { cn } from '../../lib/utils';
import { cva } from 'class-variance-authority';
import type { ReactNode } from 'react';
import { hasErrors, helperTextClassName, type InputBaseProps } from './utils';

/** Box with a floating label; `size` sets its height. Background and autofill colour: see the comment next to the box. */
const inputBoxVariants = cva(
   'relative flex min-w-0 items-center rounded-lg has-[input:autofill]:bg-signal-subtle dark:bg-input-surface dark:has-[input:autofill]:bg-signal-subtle',
   {
      variants: {
         /** `InputBaseProps.size`; if the values change, update the first-row alignment of `MultiSelect` too. */
         size: { sm: 'h-9', md: 'h-11', lg: 'h-12.5' },
      },
      defaultVariants: { size: 'md' },
   },
);

/** The resting label has the same size as the box text (`boxTextVariants`); once floated it is `text-xs` in every size. */
const restingLabelVariants = cva('', {
   variants: { size: { sm: 'text-sm/5', md: 'text-base/5', lg: 'text-lg/6' } },
   defaultVariants: { size: 'md' },
});

type InputFieldProps = Pick<InputBaseProps, 'label' | 'className' | 'boxClassName' | 'size' | 'errors' | 'description' | 'disabled'> & {
   /** `id` of the control the label belongs to. */
   htmlFor: string;
   /** Action below the box, on the right (e.g. "Forgot password?"). */
   labelAction?: ReactNode;
   /**
    * For controls that are not inputs (list, chips, file): tells whether there is a value, so the label stays up. For
    * inputs this is read from CSS (`:placeholder-shown`) and is not passed.
    */
   filled?: boolean;
   /** There is an icon on the left of the box: the resting label starts to its right. */
   hasStartIcon?: boolean;
   /**
    * Multi-line control: the box grows with its content and the resting label aligns with the first line, not the middle.
    */
   multiline?: boolean;
   /** Content below the box, before the description (e.g. a progress bar). */
   belowBox?: ReactNode;
   children: ReactNode;
};

// Border colour priority: disabled > error > focus > hover. The states are exclusive, so variant order does not matter.
const outlineClassName = (isInvalid: boolean, disabled: boolean) => {
   if (disabled) return 'border-input/50';
   if (isInvalid) return 'border-destructive field-active:border-2';
   return 'border-input field-hover:border-foreground field-active:border-2 field-active:border-primary';
};

const labelColorClassName = (isInvalid: boolean, disabled: boolean) => {
   if (isInvalid && !disabled) return 'text-destructive';
   if (disabled) return 'text-muted-foreground';
   return 'text-muted-foreground field-active:text-primary';
};

/**
 * Shared body of the inputs: a box with a floating label, then action, description and error message. The label rests
 * inside the empty box; on focus, when filled or while a list is open it moves up to the top border, which is cut behind
 * it by a `legend` notch (works on any surface). The conditions are the `field-float` / `field-active` variants in
 * `tailwind.css`. The control itself (including `aria-invalid`) belongs to the input; not meant to be used directly.
 */
export const InputField = ({
   label,
   className,
   errors = [],
   description,
   disabled = false,
   htmlFor,
   labelAction,
   filled = false,
   hasStartIcon = false,
   multiline = false,
   size,
   boxClassName,
   belowBox,
   children,
}: InputFieldProps) => {
   const isInvalid = hasErrors(errors);

   return (
      <Field data-invalid={isInvalid} data-disabled={disabled} className={cn('gap-1.5', className)}>
         {/* No overflow-hidden on the root: it would clip the floated label. The background is transparent in light
             theme and `input-surface` in dark theme: the floated label takes it via `inherit`, so a semi-transparent
             background would be painted twice on the half of the label over the box. `boxClassName` overrides it. On
             autofill the box is painted with a theme tone (`signal-subtle`): the browser's own colour ignores the theme,
             and its paint on the input is covered with the same tone in `boxInputClassName`. */}
         <div
            data-slot="input-box"
            data-filled={filled}
            className={cn(inputBoxVariants({ size }), multiline && 'h-auto items-stretch', boxClassName)}
         >
            {/* The border and label are drawn above the controls and the icons/affixes over them (z-10): autofill paints the
                input, and the half of the label over the box must not end up under that paint. */}
            <fieldset
               aria-hidden
               data-slot="input-box-outline"
               className={cn(
                  'pointer-events-none absolute inset-x-0 -top-1.25 bottom-0 z-10 m-0 min-w-0 rounded-lg border px-2 transition-colors motion-reduce:transition-none',
                  outlineClassName(isInvalid, disabled),
               )}
            >
               {/* Notch: an invisible copy of the label widens when it floats and cuts the border behind the label. */}
               <legend className="invisible float-none block h-2.75 w-auto max-w-[0.01px] p-0 text-xs/2.75 font-medium whitespace-nowrap transition-[max-width] duration-100 motion-reduce:transition-none field-float:max-w-full">
                  <span className="visible inline-block px-1.25 opacity-0">{label}</span>
               </legend>
            </fieldset>
            <FieldLabel
               htmlFor={htmlFor}
               className={cn(
                  'pointer-events-none absolute top-1/2 left-1.75 z-10 block max-w-[calc(100%-1rem)] -translate-y-1/2 truncate px-1.25 font-medium transition-[top,left,font-size,line-height,color,background-color] duration-150 ease-out motion-reduce:transition-none',
                  restingLabelVariants({ size }),
                  hasStartIcon && 'left-8.75',
                  // When empty, aligned with the first line (control top padding 12px, line 20px); floated, centred on
                  // the border.
                  multiline && 'top-3 translate-y-0 field-float:-translate-y-1/2',
                  // While up it takes the box background: if that differs from the card's (white box on a grey card), the
                  // two halves of the text do not end up on different backgrounds. The label is a direct child of the
                  // box, so `inherit` is its colour.
                  'field-float:top-0 field-float:left-2 field-float:rounded-lg field-float:bg-inherit field-float:text-xs/3.5',
                  labelColorClassName(isInvalid, disabled),
               )}
            >
               {label}
            </FieldLabel>
            {children}
         </div>
         {labelAction && <div className="-mt-0.75 flex justify-end px-1 text-xs">{labelAction}</div>}
         {belowBox}
         {description && <FieldDescription className={helperTextClassName}>{description}</FieldDescription>}
         {isInvalid && <FieldError errors={errors} className={helperTextClassName} />}
      </Field>
   );
};
