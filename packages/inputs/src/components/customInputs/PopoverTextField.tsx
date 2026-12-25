import { Button } from '../common/Button';
import { Input } from '../ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { useId, type ComponentProps, type FocusEvent, type ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { InputField } from './InputField';
import { boxInputClassName, boxTextVariants, hasErrors, leaveInputOnEnter, type InputBaseProps } from './utils';

export type PopoverTextFieldProps = InputBaseProps & {
   placeholder: string;
   /** Text shown in the box. */
   text: string;
   onTextChange: (text: string) => void;
   /** Called when focus leaves the text box; writes the typed text to the form synchronously. */
   onCommit: () => void;
   open: boolean;
   onOpenChange: (open: boolean) => void;
   /** Icon and screen reader name of the button that opens the popover. */
   triggerIcon: ReactNode;
   triggerLabel: string;
   /** Extra class of the `<input>` in the box. */
   inputClassName?: string;
   /** Extra attributes of the `<input>` that are not controlled here (e.g. `spellCheck`). */
   inputProps?: Pick<ComponentProps<'input'>, 'spellCheck' | 'autoCapitalize'>;
   /** Non-interactive content on top of the box, positioned by the caller (e.g. a colour swatch). */
   adornment?: ReactNode;
   /** Popover content. */
   children: ReactNode;
   /** Where focus goes on open; by default the first focusable element of the content. */
   initialFocus?: ComponentProps<typeof PopoverContent>['initialFocus'];
   contentRef?: ComponentProps<typeof PopoverContent>['ref'];
};

/** Whether focus stayed inside the box: moving between the text box and the button is not leaving the field. */
const staysInBox = (event: FocusEvent<HTMLElement>) => {
   const box = event.currentTarget.closest('[data-slot=input-box]');
   if (!box || !event.relatedTarget) return false;
   return box.contains(event.relatedTarget);
};

/**
 * Shared body of the inputs that can be typed into or picked from a popover (dates, colour): label, text box, the button
 * on its right with its popover, description and error message. Independent of any form library; the inputs decide how
 * values are written.
 *
 * `onBlur` (form validation) is called when the field is left: focus moves out of the box, or the user closes the
 * popover (Escape, outside click). It is not called when focus moves from the text box to the button or while the popover
 * opens: that would validate an empty value and the error would stay after picking one (same rule as `Select`). A close
 * caused by a selection is not seen here; the inputs call `onBlur` after writing the value.
 */
export const PopoverTextField = ({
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
   placeholder,
   text,
   onTextChange,
   onCommit,
   open,
   onOpenChange,
   triggerIcon,
   triggerLabel,
   inputClassName,
   inputProps,
   adornment,
   children,
   initialFocus,
   contentRef,
}: PopoverTextFieldProps) => {
   const generatedId = useId();
   const inputId = id ?? generatedId;
   const isInvalid = hasErrors(errors);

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
         <Popover
            open={open}
            onOpenChange={(nextOpen) => {
               onOpenChange(nextOpen);
               if (!nextOpen) onBlur?.();
            }}
         >
            {/* The input fills the whole box and the button sits on top of it (see `TextInput`), so the autofill
                background is the box itself. */}
            <Input
               {...inputProps}
               className={cn(boxInputClassName, boxTextVariants({ size }), 'pr-11 tabular-nums', inputClassName)}
               id={inputId}
               name={name}
               placeholder={placeholder}
               autoComplete="off"
               disabled={disabled}
               aria-invalid={isInvalid}
               value={text}
               onChange={(event) => onTextChange(event.target.value)}
               onBlur={(event) => {
                  onCommit();
                  if (staysInBox(event)) return;
                  onBlur?.();
               }}
               onKeyDown={leaveInputOnEnter}
            />
            {adornment}
            <PopoverTrigger
               disabled={disabled}
               aria-label={triggerLabel}
               onBlur={(event) => {
                  // While the popover is open focus has moved into it; while closed, leaving the box leaves the field.
                  if (open || staysInBox(event)) return;
                  onBlur?.();
               }}
               render={
                  <Button
                     variant="ghost"
                     size="icon-sm"
                     className="absolute top-1/2 right-1.5 size-8 -translate-y-1/2 text-muted-foreground"
                  />
               }
            >
               {triggerIcon}
            </PopoverTrigger>
            <PopoverContent
               ref={contentRef}
               align="end"
               sideOffset={6}
               initialFocus={initialFocus}
               className="w-auto rounded-xl p-2 shadow-lg"
            >
               {children}
            </PopoverContent>
         </Popover>
      </InputField>
   );
};
