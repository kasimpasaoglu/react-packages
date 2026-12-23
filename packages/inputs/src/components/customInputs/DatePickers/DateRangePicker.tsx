import { Button } from '../../common/Button';
import { Calendar } from '../../ui/calendar';
import { Separator } from '../../ui/separator';
import { useResetOnChange } from '../../../lib/hooks/useResetOnChange';
import type { DateRangeValue } from '../../../lib/types/dateRange';
import { cn } from '../../../lib/utils';
import { useInputsConfig } from '../../../lib/config';
import type { DateFormat } from '../../../lib/locale';
import { toDayEndIso, toDayStartIso } from '../../../lib/utils/date';
import dayjs, { type Dayjs } from 'dayjs';
import { useState } from 'react';
import type { DateRange, Matcher } from 'react-day-picker';
import type { InputBaseProps } from '../utils';
import { DateField } from './DateField';
import { DEFAULT_END_YEARS, parseRangeInput, toDayjs, validOrUndefined } from './utils';

type DateRangePickerProps = InputBaseProps & {
   value: DateRangeValue;
   onChange: (value: DateRangeValue) => void;
   minDate?: Dayjs;
   maxDate?: Dayjs;
   /** Maximum number of days between start and end (e.g. 31). */
   maxDays?: number;
};

const RANGE_SEPARATOR = ' - ';
const EMPTY_RANGE: DateRangeValue = { startDate: null, endDate: null };

const formatDay = (d: Dayjs | null, format: DateFormat) => d?.format(format) ?? '';

// Empty text if both ends are empty; if only one is set, the other side stays blank ("09/24/2026 - ").
const toDisplay = (value: DateRangeValue, format: DateFormat) => {
   const start = toDayjs(value.startDate);
   const end = toDayjs(value.endDate);
   if (!start && !end) return '';
   return formatDay(start, format) + RANGE_SEPARATOR + formatDay(end, format);
};

/**
 * Single-field date range filter: two dates in the locale's date format, joined by `-` (which only separates the two
 * dates; inside a date use `.`, `/` or nothing). A single date is a one-day range; reversed dates are swapped. Popover:
 * two months side by side plus Today / This week / This month shortcuts (clamped to min/max). The ends are **UTC ISO
 * strings, with milliseconds, of the local start / end of day**; clearing sets both to `null`. Enter does not submit the
 * form, it moves to the next input.
 */
export const DateRangePicker = ({ value, onChange, minDate, maxDate, maxDays, className, ...fieldProps }: DateRangePickerProps) => {
   const { locale } = useInputsConfig();
   const format = locale.dateFormat;
   const [text, setText] = useState(() => toDisplay(value, format));
   const [open, setOpen] = useState(false);
   // The range being picked in the calendar; after the first click the end day is awaited.
   const [draft, setDraft] = useState<DateRange | undefined>(undefined);
   const [awaitingEnd, setAwaitingEnd] = useState(false);

   // Re-derive the text when value changes from outside, without an effect. Consumers pass value as an inline object, so a
   // combined key of both ends is watched instead of the object (otherwise every parent render would erase the typed text).
   useResetOnChange(`${value.startDate ?? ''}|${value.endDate ?? ''}|${format}`, () => setText(toDisplay(value, format)));

   const start = toDayjs(value.startDate);
   const end = toDayjs(value.endDate);
   const min = validOrUndefined(minDate);
   const max = validOrUndefined(maxDate);

   const isOutOfBounds = (d: Dayjs) => Boolean(min?.isAfter(d, 'day') || max?.isBefore(d, 'day'));
   const exceedsMaxDays = (from: Dayjs, to: Dayjs) => maxDays !== undefined && to.startOf('day').diff(from.startOf('day'), 'day') > maxDays;

   // Write the ordered ends to the form: start of day and end of day (UTC ISO). Nothing is emitted if the days are the same.
   const select = (from: Dayjs, to: Dayjs) => {
      setText(formatDay(from, format) + RANGE_SEPARATOR + formatDay(to, format));
      if (start?.isSame(from, 'day') && end?.isSame(to, 'day')) return;
      onChange({ startDate: toDayStartIso(from), endDate: toDayEndIso(to) });
   };

   // Write the typed text to the form. Synchronous, so the value is not lost in a race between blur and a submit button.
   // Not written on every keystroke: partial input must not reach the form or trigger needless queries in filters.
   const commit = () => {
      if (text.trim() === '') {
         // First reset the text to the current value: if the parent accepts the empty range, value changes and
         // useResetOnChange clears the text again; if it ignores it, the field shows the old range.
         setText(toDisplay(value, format));
         if (value.startDate || value.endDate) onChange(EMPTY_RANGE);
         return;
      }

      const parsed = parseRangeInput(text, format);
      // Each end takes the first candidate within bounds; for a two-digit year, 19yy is tried if 20yy is out of bounds.
      let from = parsed?.from.find((d) => !isOutOfBounds(d));
      let to = parsed?.to.find((d) => !isOutOfBounds(d));
      if (from && to && from.isAfter(to, 'day')) [from, to] = [to, from];
      if (!from || !to || exceedsMaxDays(from, to)) {
         // Invalid, out of bounds or too long: revert to the last valid value, do not write to the form.
         setText(toDisplay(value, format));
         return;
      }

      select(from, to);
   };

   const openCalendar = () => {
      let current: DateRange | undefined;
      if (start && end) current = { from: start.toDate(), to: end.toDate() };
      setDraft(current);
      setAwaitingEnd(false);
      setOpen(true);
   };

   const closeCalendar = () => {
      // Clicking outside after a single click writes the picked day as a one-day range.
      if (awaitingEnd && draft?.from) select(dayjs(draft.from), dayjs(draft.from));
      setAwaitingEnd(false);
      setOpen(false);
   };

   const handleOpenChange = (next: boolean) => {
      if (next) {
         openCalendar();
         return;
      }
      closeCalendar();
   };

   // Click 1 picks the start; click 2 picks the end, writes the range and closes. Reversed clicks swap the ends.
   const handleDayClick = (day: Date, isDisabled: boolean) => {
      if (isDisabled) return;
      if (!awaitingEnd || !draft?.from) {
         setDraft({ from: day, to: day });
         setAwaitingEnd(true);
         return;
      }

      let from = dayjs(draft.from);
      let to = dayjs(day);
      if (from.isAfter(to, 'day')) [from, to] = [to, from];
      select(from, to);
      setAwaitingEnd(false);
      setOpen(false);
      // `DateField` does not see a close caused by a selection; validation runs here with the new value.
      fieldProps.onBlur?.();
   };

   // Shortcut ranges are clamped to min/max (e.g. if maxDate is today, "This month" is start of month → today); a shortcut
   // that becomes empty after clamping or exceeds maxDays is disabled.
   const clampRange = (from: Dayjs, to: Dayjs): [Dayjs, Dayjs] | null => {
      let clampedFrom = from;
      let clampedTo = to;
      if (min?.isAfter(clampedFrom, 'day')) clampedFrom = min;
      if (max?.isBefore(clampedTo, 'day')) clampedTo = max;
      if (clampedFrom.isAfter(clampedTo, 'day') || exceedsMaxDays(clampedFrom, clampedTo)) return null;
      return [clampedFrom, clampedTo];
   };

   const handlePreset = (range: [Dayjs, Dayjs] | null) => {
      if (!range) return;
      select(range[0], range[1]);
      setAwaitingEnd(false);
      setOpen(false);
      fieldProps.onBlur?.();
   };

   const today = dayjs();
   const weekStartsOn = locale.calendar.options?.weekStartsOn ?? 1;
   const weekStart = today.subtract((today.day() - weekStartsOn + 7) % 7, 'day');
   const presets = [
      { label: locale.inputs.today, range: clampRange(today, today) },
      { label: locale.inputs.thisWeek, range: clampRange(weekStart, weekStart.add(6, 'day')) },
      { label: locale.inputs.thisMonth, range: clampRange(today.startOf('month'), today.endOf('month')) },
   ];

   const disabledDays: Matcher[] = [];
   if (min) disabledDays.push({ before: min.toDate() });
   if (max) disabledDays.push({ after: max.toDate() });
   // While the end is awaited, days further than maxDays from the start cannot be picked.
   if (awaitingEnd && draft?.from && maxDays !== undefined) {
      const anchorDay = dayjs(draft.from);
      disabledDays.push({ before: anchorDay.subtract(maxDays, 'day').toDate() }, { after: anchorDay.add(maxDays, 'day').toDate() });
   }

   return (
      <DateField
         {...fieldProps}
         className={cn('min-w-64', className)}
         placeholder={locale.datePlaceholder + RANGE_SEPARATOR + locale.datePlaceholder}
         text={text}
         onTextChange={setText}
         onCommit={commit}
         open={open}
         onOpenChange={handleOpenChange}
      >
         <div className="flex gap-2">
            {/* Range shortcuts: a narrow vertical list left of the calendar. */}
            <div role="group" aria-label={locale.inputs.quickRanges} className="flex min-w-22 flex-col gap-0.5">
               {presets.map((preset) => (
                  <Button
                     key={preset.label}
                     type="button"
                     variant="ghost"
                     size="sm"
                     className="justify-start"
                     disabled={!preset.range}
                     onClick={() => handlePreset(preset.range)}
                  >
                     {preset.label}
                  </Button>
               ))}
            </div>
            <Separator orientation="vertical" />

            {/* Two months side by side; outside days are hidden so the same day does not show in both grids and confuse. */}
            <Calendar
               mode="range"
               autoFocus
               resetOnSelect
               locale={locale.calendar}
               numberOfMonths={2}
               showOutsideDays={false}
               captionLayout="dropdown"
               selected={draft}
               defaultMonth={start?.toDate()}
               startMonth={min?.toDate()}
               endMonth={(max ?? dayjs().add(DEFAULT_END_YEARS, 'year')).toDate()}
               disabled={disabledDays}
               onDayClick={(day, modifiers) => handleDayClick(day, modifiers.disabled)}
            />
         </div>
      </DateField>
   );
};
