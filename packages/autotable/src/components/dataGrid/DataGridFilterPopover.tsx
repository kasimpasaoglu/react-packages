import type { PopoverRootChangeEventDetails } from '@base-ui/react/popover';
import { useRef, useState, type KeyboardEvent } from 'react';
import { Button, Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@kasimpasaoglu/react-inputs/internal';
import { useDataGridConfig } from '../../lib/config';
import type { DataGridFilterValue } from '../../lib/types/dataGridFilter';
import { cn } from '../../lib/utils';
import { DataGridFilterCell } from './DataGridFilterCell';
import type { DataGridColumnFilter, DataGridFilterInputs, DataGridRow } from './types';

type FilterChange = (value: DataGridFilterValue | undefined) => void;

/** An empty draft (blank text, no option, open range, full number range) removes the filter; text is trimmed. */
const normalizeDraft = <TRow extends DataGridRow>(
   filter: DataGridColumnFilter<TRow>,
   value: DataGridFilterValue | undefined,
): DataGridFilterValue | undefined => {
   if (typeof value === 'string') return value.trim() || undefined;
   if (Array.isArray(value)) {
      if (value.length === 0) return undefined;
      return value;
   }
   if (typeof value === 'object' && 'startDate' in value && !value.startDate && !value.endDate) return undefined;
   if (filter.type === 'numberRange' && typeof value === 'object' && 'min' in value) {
      if (value.min <= filter.min && value.max >= filter.max) return undefined;
   }
   return value;
};

const sameValue = (a: DataGridFilterValue | undefined, b: DataGridFilterValue | undefined) => JSON.stringify(a) === JSON.stringify(b);

type FilterPanelProps<TRow extends DataGridRow> = {
   label: string;
   filter: DataGridColumnFilter<TRow>;
   inputs: DataGridFilterInputs;
   value: DataGridFilterValue | undefined;
   /** Every change of the draft; the popover reads the latest one from here when it closes. */
   onDraftChange: FilterChange;
   /** Writes the given value and closes (single choice, "Clear"). */
   onApply: FilterChange;
   /** Writes the latest draft and closes ("Apply"). */
   onSubmit: () => void;
};

/** Mounted while the popover is open, so the draft starts from the active value each time. */
const FilterPanel = <TRow extends DataGridRow>({ label, filter, inputs, value, onDraftChange, onApply, onSubmit }: FilterPanelProps<TRow>) => {
   const messages = useDataGridConfig().locale.grid;
   const [draft, setDraft] = useState(value);
   const changeDraft = (next: DataGridFilterValue | undefined) => {
      setDraft(next);
      onDraftChange(next);
   };

   let hint = '';
   if (filter.type === 'text') hint = messages.enterToApply;
   if (filter.type === 'multiSelect') {
      hint = messages.all;
      if (Array.isArray(draft) && draft.length > 0) hint = messages.selectedCount(draft.length);
   }
   let inputLabel = label;
   if (filter.type === 'text') inputLabel = messages.contains;

   return (
      <>
         <PopoverHeader className="flex-row items-center justify-between gap-2">
            <PopoverTitle className="font-semibold">{label}</PopoverTitle>
            {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
         </PopoverHeader>
         <DataGridFilterCell label={inputLabel} filter={filter} inputs={inputs} value={draft} onChange={changeDraft} onApply={onApply} />
         <div className="flex justify-end gap-1.5 border-t pt-2.5">
            <Button variant="ghost" size="sm" onClick={() => onApply(undefined)}>
               {messages.clear}
            </Button>
            <Button size="sm" onClick={onSubmit}>
               {messages.apply}
            </Button>
         </div>
      </>
   );
};

type DataGridFilterPopoverProps<TRow extends DataGridRow> = {
   /** Column header. */
   label: string;
   filter: DataGridColumnFilter<TRow>;
   value: DataGridFilterValue | undefined;
   onChange: FilterChange;
   /** Controlled, because the chip in the toolbar opens the same popover. */
   open: boolean;
   onOpenChange: (open: boolean) => void;
};

/**
 * Filter button of a header and its popover. The input edits a draft; "Apply", Enter and clicking outside (the filter
 * button included) write it, only Escape discards it (with an option list open, Escape closes the list first). A single
 * choice is written as soon as it is made. "Clear" removes the filter.
 *
 * Plain Enter applies only in text boxes; on buttons and calendar days it does their own job. In an open option list Enter
 * toggles the option highlighted with the keyboard, but applies if the last interaction was with the mouse: the highlight
 * also follows the mouse, and Enter must not undo the option that was just clicked. Cmd/Ctrl+Enter applies everywhere.
 *
 * Without an active filter the button shows only while the header is hovered or focused.
 */
export const DataGridFilterPopover = <TRow extends DataGridRow>({
   label,
   filter,
   value,
   onChange,
   open,
   onOpenChange,
}: DataGridFilterPopoverProps<TRow>) => {
   const { locale, icons, filterInputs } = useDataGridConfig();
   const inputs: DataGridFilterInputs = filter.renderInput ? { [filter.type]: filter.renderInput } : filterInputs;
   const isCustom = inputs[filter.type] !== undefined;
   const active = value !== undefined;
   // Latest draft, `null` if unchanged since opening. A ref: the date box writes the draft on Enter and the same event
   // bubbles up here and applies it, before the state is updated.
   const latestDraft = useRef<{ value: DataGridFilterValue | undefined } | null>(null);
   // Whether the last interaction inside was with the mouse: decides what Enter does in an open list.
   const pointerLast = useRef(false);
   // Element of the last press inside the popover in React terms: also the list a custom input opens in its own portal.
   const pressedInside = useRef<EventTarget | null>(null);

   const close = (next: DataGridFilterValue | undefined) => {
      latestDraft.current = null;
      pointerLast.current = false;
      const normalized = normalizeDraft(filter, next);
      if (!sameValue(normalized, value)) onChange(normalized);
      onOpenChange(false);
   };

   const submit = () => {
      let next = value;
      if (latestDraft.current) next = latestDraft.current.value;
      close(next);
   };

   const cancel = () => {
      latestDraft.current = null;
      pointerLast.current = false;
      onOpenChange(false);
   };

   const handleOpenChange = (nextOpen: boolean, details: PopoverRootChangeEventDetails) => {
      if (nextOpen) {
         latestDraft.current = null;
         pointerLast.current = false;
         onOpenChange(true);
         return;
      }
      // The list of a custom input may sit outside the popover in the DOM; using it is not leaving the popover.
      if (isCustom && (details.reason === 'focus-out' || details.event.target === pressedInside.current)) {
         details.cancel();
         return;
      }
      if (details.reason === 'escape-key') {
         cancel();
         return;
      }
      submit();
   };

   // Enter and Escape are caught before they reach a combobox, which would stop them from bubbling.
   const handleKeyDownCapture = (event: KeyboardEvent<HTMLDivElement>) => {
      // The rules below fit the built-in comboboxes; a custom input handles its own keys.
      if (isCustom) return;
      const { target } = event;
      if (!(target instanceof HTMLInputElement) || !target.hasAttribute('aria-expanded')) {
         pointerLast.current = false;
         return;
      }
      // With the list closed a combobox clears its selection on Escape; here Escape means cancel.
      if (event.key === 'Escape' && target.getAttribute('aria-expanded') === 'false') {
         event.preventDefault();
         event.stopPropagation();
         cancel();
         return;
      }
      if (event.key !== 'Enter') {
         pointerLast.current = false;
         return;
      }
      if (event.nativeEvent.isComposing || !pointerLast.current || !target.hasAttribute('aria-activedescendant')) return;
      event.preventDefault();
      event.stopPropagation();
      submit();
   };

   const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
      // A custom input used Enter itself (e.g. to pick an option).
      if (isCustom && event.defaultPrevented) return;
      const modified = event.metaKey || event.ctrlKey;
      if (!modified && !(event.target instanceof HTMLInputElement)) return;
      event.preventDefault();
      submit();
   };

   return (
      <Popover open={open} onOpenChange={handleOpenChange}>
         <PopoverTrigger
            aria-label={locale.grid.filterBy(label)}
            title={locale.grid.filterBy(label)}
            onPointerDown={(event) => event.stopPropagation()}
            className={cn(
               'relative flex size-5.5 flex-none items-center justify-center rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
               active && 'bg-signal text-signal-foreground',
               !active &&
                  'text-muted-foreground opacity-0 group-hover/head:opacity-100 hover:bg-foreground/10 hover:text-foreground focus-visible:opacity-100 data-popup-open:opacity-100',
            )}
         >
            <icons.filter className="size-3.5" />
         </PopoverTrigger>
         <PopoverContent
            align="start"
            className="w-80 gap-3 p-3"
            onKeyDownCapture={handleKeyDownCapture}
            onPointerDownCapture={(event) => {
               pointerLast.current = true;
               pressedInside.current = event.target;
            }}
            // React events bubble from the portal to the header: a press in here must not start dragging the column.
            onPointerDown={(event) => event.stopPropagation()}
            onKeyDown={handleKeyDown}
         >
            <FilterPanel
               label={label}
               filter={filter}
               inputs={inputs}
               value={value}
               onDraftChange={(next) => {
                  latestDraft.current = { value: next };
               }}
               onApply={close}
               onSubmit={submit}
            />
         </PopoverContent>
      </Popover>
   );
};
