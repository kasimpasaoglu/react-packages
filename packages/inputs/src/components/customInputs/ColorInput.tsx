import { useState } from 'react';
import { useInputsConfig } from '../../lib/config';
import { PaletteIcon } from '../../lib/icons';
import { formatColor, parseColor, type ColorFormat } from '../../lib/utils/color';
import { ColorPalette } from './ColorPalette';
import { PopoverTextField } from './PopoverTextField';
import type { InputBaseProps } from './utils';

export type ColorInputProps = InputBaseProps & {
   /** The colour as text; empty when there is none (`null` and `undefined` also count as empty). */
   value: string | null | undefined;
   /** Called on every keystroke and palette move. Typed text arrives as it is, so it may not be a valid colour (yet). */
   onChange: (value: string) => void;
   /** Format written by the palette and on leaving the box. Default `hex` (`#rrggbb`). */
   format?: ColorFormat;
   /** Shown on focus; an example in `format` when omitted. */
   placeholder?: string;
};

const EXAMPLES: Record<ColorFormat, string> = { hex: '#3b82f6', rgb: 'rgb(59, 130, 246)', hsl: 'hsl(217, 91%, 60%)' };

/**
 * Colour input: a text box that can be typed into, with a palette in a popover. Any supported format can be typed; on
 * leaving the box it is converted to `format`. Text that is not a colour is left as it is, for the form to validate. Enter
 * does not submit the form, it moves to the next input.
 */
export const ColorInput = ({ value, onChange, format = 'hex', placeholder = EXAMPLES[format], ...fieldProps }: ColorInputProps) => {
   const { locale } = useInputsConfig();
   const [open, setOpen] = useState(false);
   const text = value ?? '';
   const color = parseColor(text);

   const commit = () => {
      const next = color ? formatColor(color, format) : text.trim();
      // A stored `#3B82F6` is not rewritten just because the user passed through the box.
      if (next.toLowerCase() !== text.toLowerCase()) onChange(next);
   };

   return (
      <PopoverTextField
         {...fieldProps}
         placeholder={placeholder}
         text={text}
         onTextChange={onChange}
         onCommit={commit}
         open={open}
         onOpenChange={setOpen}
         triggerIcon={<PaletteIcon />}
         triggerLabel={locale.inputs.openColorPalette}
         inputClassName="pr-18"
         inputProps={{ spellCheck: false, autoCapitalize: 'none' }}
         adornment={
            color && (
               <span
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 right-11 size-5 -translate-y-1/2 rounded-md ring-1 ring-foreground/20 ring-inset"
                  style={{ backgroundColor: formatColor(color, 'hex') }}
               />
            )
         }
      >
         <div className="w-56 p-1">
            <ColorPalette value={text} onChange={onChange} format={format} />
         </div>
      </PopoverTextField>
   );
};
