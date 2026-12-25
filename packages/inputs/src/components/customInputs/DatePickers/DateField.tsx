import { useRef } from 'react';
import { useInputsConfig } from '../../../lib/config';
import { CalendarIcon } from '../../../lib/icons';
import { PopoverTextField, type PopoverTextFieldProps } from '../PopoverTextField';

type DateFieldProps = Omit<PopoverTextFieldProps, 'triggerIcon' | 'triggerLabel' | 'initialFocus' | 'contentRef'>;

/** Shared body of the date pickers: `PopoverTextField` with the calendar button. */
export const DateField = (props: DateFieldProps) => {
   const { locale } = useInputsConfig();
   const contentRef = useRef<HTMLDivElement>(null);

   // On open, focus goes to the calendar's focus target (selected day, otherwise today) for arrow key navigation. The day
   // button of the shadcn Calendar does not attach `ref`, so DayPicker's own `autoFocus` cannot move focus; the target is
   // the only day with `tabindex="0"` (roving tabindex). If none is found, the Base UI default (first focusable) applies.
   const focusCalendarDay = () => contentRef.current?.querySelector<HTMLElement>('[data-slot=calendar] button[tabindex="0"]') ?? true;

   return (
      <PopoverTextField
         {...props}
         triggerIcon={<CalendarIcon />}
         triggerLabel={locale.inputs.openCalendar}
         initialFocus={focusCalendarDay}
         contentRef={contentRef}
      />
   );
};
