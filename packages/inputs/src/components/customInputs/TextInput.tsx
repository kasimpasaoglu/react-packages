import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Button } from '../common/Button';
import { FieldDescription } from '../ui/field';
import { Input } from '../ui/input';
import { useInputsConfig } from '../../lib/config';
import { useCapsLock } from '../../lib/hooks/useCapsLock';
import { cn } from '../../lib/utils';
import { InputField } from './InputField';
import { boxInputClassName, boxTextVariants, hasErrors, helperTextClassName, type InputBaseProps } from './utils';

// HTML defines `prefix` as an RDFa attribute (string); it is omitted to avoid the name clash and keep it out of the DOM.
// The native `size` (width in characters, overridden by `w-full` anyway) is replaced by the box height of `InputBaseProps`.
type TextInputProps = Omit<ComponentProps<'input'>, keyof InputBaseProps | 'prefix'> &
   InputBaseProps & {
      /**
       * Fixed text on the left of the box (e.g. `+90`). The resting label starts at the same place, so the text is hidden
       * until the label floats (focus, filled). Not combined with `startIcon`.
       */
      prefix?: ReactNode;
      /** Fixed text on the right of the box (e.g. `@example.com`). */
      suffix?: ReactNode;
      /** Icon on the left of the box. */
      startIcon?: ReactNode;
      /** Action on the right of the box (e.g. a copy button). */
      endAction?: ReactNode;
      /** Show / hide button of a `type="password"` box. Default `true`. */
      revealable?: boolean;
      /** Action below the box, on the right (e.g. "Forgot password?"). */
      labelAction?: ReactNode;
      /** Extra class of the `<input>` in the box (e.g. a monospace font for an IBAN). */
      inputClassName?: string;
      /** Extra class of the fixed text cell (e.g. a cell with a background, separated by a line). */
      suffixClassName?: string;
   };

/**
 * Writes the width of the left (`--input-start-space`) or right (`--input-end-space`) affix to the box; that is the
 * input's padding on that side, so text does not run under the affixes. The width is measured because it depends on the
 * content; a CSS variable rather than state is written, so there is no re-render. The identity is stable: React calls it
 * only when the element is attached, and the returned function stops observing; hence one per side at module level.
 */
const reserveSpace = (property: string) => (el: HTMLElement | null) => {
   const box = el?.parentElement;
   if (!el || !box) return undefined;
   const observer = new ResizeObserver(() => box.style.setProperty(property, `${el.offsetWidth}px`));
   observer.observe(el);
   return () => observer.disconnect();
};
const reserveStartSpace = reserveSpace('--input-start-space');
const reserveEndSpace = reserveSpace('--input-end-space');

/** Separate component so that only password boxes listen for Caps Lock; mounted all along to know it before focus. */
const CapsLockHint = ({ visible }: { visible: boolean }) => {
   const { locale, icons } = useInputsConfig();
   const capsLock = useCapsLock();
   if (!visible || !capsLock) return null;
   return (
      <FieldDescription role="status" className={cn(helperTextClassName, 'flex items-center gap-1')}>
         <icons.capsLock className="size-3.5" />
         {locale.inputs.capsLockOn}
      </FieldDescription>
   );
};

/**
 * Text box with a floating label: the box, then description and error message. Independent of any form library; `value`,
 * `onChange`, `onBlur`, `placeholder`, `type` and other props go to the input as they are. The placeholder shows only on
 * focus. `type="password"` adds a show / hide button (`revealable`) and, while focused without an error, a Caps Lock hint.
 *
 * The input fills the whole box; icon, fixed text and action sit on top of it and the input's padding makes room for
 * them. This way the area painted by browser autofill is the box itself (no separate box between the affixes).
 */
export const TextInput = ({
   label,
   errors,
   description,
   prefix,
   suffix,
   startIcon,
   endAction,
   revealable = true,
   labelAction,
   inputClassName,
   suffixClassName,
   id,
   className,
   size,
   boxClassName,
   disabled,
   // An empty placeholder is still set: label floating is read from `:placeholder-shown`.
   placeholder = ' ',
   type,
   onFocus,
   onBlur,
   ...inputProps
}: TextInputProps) => {
   const generatedId = useId();
   const inputId = id ?? generatedId;
   const { locale, icons } = useInputsConfig();
   const [revealed, setRevealed] = useState(false);
   const [focused, setFocused] = useState(false);

   const isPassword = type === 'password';
   const isInvalid = hasErrors(errors);
   const hasReveal = isPassword && revealable;
   const isRevealed = hasReveal && revealed;
   const RevealIcon = isRevealed ? icons.hidePassword : icons.showPassword;
   const revealLabel = isRevealed ? locale.inputs.hidePassword : locale.inputs.showPassword;
   const hasEnd = Boolean(suffix || endAction || hasReveal);

   return (
      <InputField
         label={label}
         htmlFor={inputId}
         className={className}
         errors={errors}
         description={description}
         disabled={disabled}
         labelAction={labelAction}
         hasStartIcon={Boolean(startIcon)}
         size={size}
         boxClassName={boxClassName}
         belowBox={isPassword && <CapsLockHint visible={focused && !isInvalid} />}
      >
         <Input
            {...inputProps}
            type={isRevealed ? 'text' : type}
            onFocus={(event) => {
               setFocused(true);
               onFocus?.(event);
            }}
            onBlur={() => {
               setFocused(false);
               onBlur?.();
            }}
            id={inputId}
            disabled={disabled}
            placeholder={placeholder}
            aria-invalid={isInvalid}
            className={cn(
               boxInputClassName,
               boxTextVariants({ size }),
               startIcon && 'pl-10',
               prefix && 'pl-(--input-start-space)',
               hasEnd && 'pr-(--input-end-space)',
               // Edge draws a reveal button of its own.
               isPassword && '[&::-ms-reveal]:hidden',
               inputClassName,
            )}
         />
         {startIcon && (
            <span className="pointer-events-none absolute top-1/2 left-3.5 flex -translate-y-1/2 text-muted-foreground [&>svg:not([class*='size-'])]:size-4">
               {startIcon}
            </span>
         )}
         {prefix && (
            // The resting label also starts at the left of the box; hidden until the label floats (focus, filled) to avoid
            // overlap. Clicks pass through to the input; the width is measured and written to the input's left padding.
            <span
               ref={reserveStartSpace}
               className="pointer-events-none absolute inset-y-0 left-0 flex items-center pr-1 pl-3 font-mono text-sm text-muted-foreground opacity-0 transition-opacity duration-150 motion-reduce:transition-none field-float:opacity-100"
            >
               {prefix}
            </span>
         )}
         {hasEnd && (
            // The group lets clicks through so that clicking the fixed text focuses the input; the action stays clickable.
            // The cell spans the box height (`items-stretch`): a cell with a background fills the box top to bottom.
            <div ref={reserveEndSpace} className="pointer-events-none absolute inset-y-0 right-0 flex items-stretch">
               {suffix && (
                  <span className={cn('flex items-center pr-3 pl-1 font-mono text-sm text-muted-foreground', suffixClassName)}>
                     {suffix}
                  </span>
               )}
               {(endAction || hasReveal) && (
                  <span className="pointer-events-auto flex items-center pr-2">
                     {endAction}
                     {hasReveal && (
                        <Button
                           type="button"
                           variant="ghost"
                           size="icon-sm"
                           className="text-muted-foreground"
                           disabled={disabled}
                           aria-label={revealLabel}
                           title={revealLabel}
                           onClick={() => setRevealed(!revealed)}
                        >
                           <RevealIcon />
                        </Button>
                     )}
                  </span>
               )}
            </div>
         )}
      </InputField>
   );
};
