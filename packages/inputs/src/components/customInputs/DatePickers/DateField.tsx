import { Button } from '../../common/Button';
import { Input } from '../../ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '../../ui/popover';
import { useId, useRef, type FocusEvent, type ReactNode } from 'react';
import { useInputsConfig } from '../../../lib/config';
import { CalendarIcon } from '../../../lib/icons';
import { cn } from '../../../lib/utils';
import { InputField } from '../InputField';
import { boxInputClassName, boxTextVariants, hasErrors, leaveInputOnEnter, type InputBaseProps } from '../utils';

type DateFieldProps = InputBaseProps & {
   placeholder: string;
   /** Text shown in the box; the pickers keep it in their own local state. */
   text: string;
   onTextChange: (text: string) => void;
   /** Called when focus leaves the text box; writes the typed text to the form synchronously. */
   onCommit: () => void;
   open: boolean;
   onOpenChange: (open: boolean) => void;
   /** Popover content (the calendar and the lists next to it). */
   children: ReactNode;
};

/** Whether focus stayed inside the box: moving between the text box and the calendar button is not leaving the field. */
const staysInBox = (event: FocusEvent<HTMLElement>) => {
   const box = event.currentTarget.closest('[data-slot=input-box]');
   if (!box || !event.relatedTarget) return false;
   return box.contains(event.relatedTarget);
};

/**
 * Shared body of the date pickers: label, a text box that can be typed into, the calendar button on its right with its
 * popover, description and error message. Independent of any form library; the pickers decide how values are written.
 *
 * `onBlur` (form validation) is called when the field is left: focus moves out of the box, or the user closes the
 * calendar (Escape, outside click). It is not called when focus moves from the text box to the calendar button or while
 * the calendar opens: that would validate an empty value and the error would stay after picking a date (same rule as
 * `Select`). `DateField` does not see a close caused by a selection; the pickers call `onBlur` after writing the value.
 */
export const DateField = ({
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
   children,
}: DateFieldProps) => {
   const { locale } = useInputsConfig();
   const generatedId = useId();
   const inputId = id ?? generatedId;
   const isInvalid = hasErrors(errors);
   const contentRef = useRef<HTMLDivElement>(null);

   // On open, focus goes to the calendar's focus target (selected day, otherwise today) for arrow key navigation. The day
   // button of the shadcn Calendar does not attach `ref`, so DayPicker's own `autoFocus` cannot move focus; the target is
   // the only day with `tabindex="0"` (roving tabindex). If none is found, the Base UI default (first focusable) applies.
   const focusCalendarDay = () => contentRef.current?.querySelector<HTMLElement>('[data-slot=calendar] button[tabindex="0"]') ?? true;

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
            {/* The input fills the whole box and the calendar button sits on top of it (see `TextInput`), so the autofill
                background is the box itself. */}
            <Input
               className={cn(boxInputClassName, boxTextVariants({ size }), 'pr-11 tabular-nums')}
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
            <PopoverTrigger
               disabled={disabled}
               aria-label={locale.inputs.openCalendar}
               onBlur={(event) => {
                  // While the calendar is open focus has moved into it; while closed, leaving the box leaves the field.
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
               <CalendarIcon />
            </PopoverTrigger>
            <PopoverContent
               ref={contentRef}
               align="end"
               sideOffset={6}
               initialFocus={focusCalendarDay}
               className="w-auto rounded-xl p-2 shadow-lg"
            >
               {children}
            </PopoverContent>
         </Popover>
      </InputField>
   );
};
