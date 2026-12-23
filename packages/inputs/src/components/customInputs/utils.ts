import { Combobox } from '@base-ui/react/combobox';
import { cva } from 'class-variance-authority';
import type { KeyboardEvent, ReactNode } from 'react';
import type { FormErrorType } from '../../lib/types/form';
import type { InputOption } from '../../lib/types/option';
import { foldSearchText } from '../../lib/utils/text';

/** Common field props exposed by all inputs. */
export type InputBaseProps = {
   label: string;
   name?: string;
   id?: string;
   /** Goes to the root wrapper (grid placement such as `col-span-2`). */
   className?: string;
   /**
    * Goes to the box with the floating label: appearance specific to one place, such as a background (e.g. `bg-white` on
    * a sign-in page); height is set with `size`. The floated label takes its background from the box, so the background
    * should be opaque (a semi-transparent one is painted twice on the half of the label over the box). Not on `Checkbox`.
    */
   boxClassName?: string;
   /**
    * Box height: `sm` 36px, `md` 44px (default), `lg` 50px. The box text and resting label also go one step smaller /
    * larger (14 / 16 / 18px; `boxTextVariants`). A height given with `boxClassName` overrides it. Not on `Checkbox`.
    */
   size?: 'sm' | 'md' | 'lg';
   disabled?: boolean;
   /**
    * Shown in red below the box; if not empty the field looks invalid. A single error is plain text, several are a list.
    * With TanStack Form, pass `field.state.meta.errors` as it is.
    */
   errors?: (FormErrorType | undefined)[];
   /** Description text below the box. */
   description?: ReactNode;
   /** Called when the field is left, AFTER the value has been written to the form. */
   onBlur?: () => void;
};

// The class constants below are plain variables: keep the canonical Tailwind spelling by hand.

/**
 * `Input` / `InputGroupInput` inside an `InputField` box: drops its own border, ring and background and fills the box.
 * The placeholder shows only on focus; while empty the label takes its place. Browser autofill paints the input its own
 * colour (`!important`, cannot be overridden with `background-color`); a full-size inset shadow covers it with the same
 * theme tone as the box, and the text colour follows the theme too. Font size belongs to `size`: add `boxTextVariants`.
 */
export const boxInputClassName =
   'h-full rounded-lg border-0 bg-transparent px-3 py-0 font-medium shadow-none placeholder:text-transparent autofill:shadow-[inset_0_0_0_1000px_var(--signal-subtle,var(--accent))] autofill:[-webkit-text-fill-color:var(--foreground)] focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent field-active:placeholder:text-muted-foreground';

/** `InputGroup` inside an `InputField` box: border, focus ring and background are left to the box. */
export const boxGroupClassName =
   'h-full rounded-lg border-0 has-disabled:bg-transparent has-[[data-slot=input-group-control]:focus-visible]:ring-0 has-[[data-slot][aria-invalid=true]]:ring-0 dark:bg-transparent dark:has-disabled:bg-transparent';

/**
 * Font size of the box text: one step smaller / larger as `size` shrinks or grows the box (14 / 16 / 18px). The `md:`
 * variant overrides the `md:text-sm` of `ui/input`.
 */
export const boxTextVariants = cva('', {
   variants: { size: { sm: 'text-sm md:text-sm', md: 'text-base md:text-base', lg: 'text-lg md:text-lg' } },
   defaultVariants: { size: 'md' },
});

/** `boxTextVariants` for an `InputGroup`: the font size goes to the input in the group (`input-group-control`). */
export const boxGroupTextVariants = cva('', {
   variants: {
      size: {
         sm: '*:data-[slot=input-group-control]:text-sm md:*:data-[slot=input-group-control]:text-sm',
         md: '*:data-[slot=input-group-control]:text-base md:*:data-[slot=input-group-control]:text-base',
         lg: '*:data-[slot=input-group-control]:text-lg md:*:data-[slot=input-group-control]:text-lg',
      },
   },
   defaultVariants: { size: 'md' },
});

/**
 * Description and error text below the box: aligned with the text in the box, 3px below it. The `last:` /
 * `nth-last-2:` spacings of `FieldDescription` are set to the same value.
 */
export const helperTextClassName = '-mt-0.75 px-3 text-xs/3.75 last:-mt-0.75 nth-last-2:-mt-0.75';

/** The 18px box of `Checkbox` (`ui/checkbox` draws 16px). */
export const checkboxBoxClassName = 'size-4.5 rounded-[5px] border-[1.5px]';

/** Whether the `errors` array holds a real error (TanStack Form leaves `undefined` for a passing validator). */
export const hasErrors = (errors: (FormErrorType | undefined)[] = []) => errors.some((error) => error !== undefined);

const nonTextInputTypes = ['hidden', 'checkbox', 'radio', 'file', 'button', 'submit', 'reset', 'image'];

/** Whether this is a visible, typeable input that can take focus. Base UI's hidden form inputs have `tabIndex={-1}`. */
const isTextEntry = (element: Element): element is HTMLInputElement | HTMLTextAreaElement => {
   if (!(element instanceof HTMLInputElement) && !(element instanceof HTMLTextAreaElement)) return false;
   if (nonTextInputTypes.includes(element.type) || element.matches(':disabled') || element.readOnly) return false;
   return element.tabIndex >= 0 && element.getClientRects().length > 0;
};

/**
 * `onKeyDown` of number and date boxes: Enter does not submit the form but moves focus to the next text input in it; if
 * there is none (or the box is outside a form), the box is blurred. Buttons get no focus. The box's blur writes the value.
 */
export const leaveInputOnEnter = (event: KeyboardEvent<HTMLInputElement>) => {
   if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
   event.preventDefault();

   const input = event.currentTarget;
   const elements = Array.from(input.form?.elements ?? []);
   const next = elements.slice(elements.indexOf(input) + 1).find(isTextEntry);
   if (next) next.focus();
   else input.blur();
};

/**
 * Turns options into a Combobox collection: the Combobox value is the `value` string, not the option object; the label is
 * used in the list, in the box and in search.
 */
export const toComboboxItems = <T extends string>(options: readonly InputOption<T>[]) =>
   Combobox.createItems(options, { getValue: (option) => option.value, getLabel: (option) => option.label });

/**
 * Combobox search filter: labels and query are folded with `foldSearchText`, so case, accents and the Turkish dotted /
 * dotless i do not matter. Base UI's `locale="tr"` comparison is not used because it treats `i` and `I` as different.
 */
export const filterByFoldedLabel = <T extends string>(option: InputOption<T>, query: string) =>
   foldSearchText(option.label).includes(foldSearchText(query.trim()));
